// One component: a container app with its own user-assigned identity (FR-011, FR-015, FR-017).
// Secrets are key vault references read with that identity; nothing secret is a plain setting (NFR-ARC-11, G-01, G-02).
// Outside working hours the app scales to zero; a Production environment passes no hours and never scales down (FR-015).
@description('Container app name from the profile.')
param appName string
@description('Identity name from the profile.')
param identityName string
param location string
param tags object
param environmentId string
param registryName string
param keyVaultName string
@description('Secrets this component reads from its own vault: the setting that carries each, and the secret name.')
param secretSettings array = []
@description('Settings that hold no secret, each as a name and a value.')
param plainSettings array = []
@description('Image reference, supplied at deploy time in the environment\'s own registry.')
param image string
@description('CPU and memory from the profile, for example { cpu: 0.5, memory: \'1Gi\' }.')
param size object
param maxReplicas int
@description('True gives internal ingress; the background service has none.')
param hasIngress bool
@description('Working hours from the profile; empty for Production.')
param workingHours object = {}
param probePort int = 8080

var keyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var acrPull = '7f951dda-4ed3-4680-a7ca-43fe172d538d'
var scalesToZero = !empty(workingHours)
var dayNumbers = { Sun: '0', Mon: '1', Tue: '2', Wed: '3', Thu: '4', Fri: '5', Sat: '6' }
var days = scalesToZero ? join(map(workingHours.days, day => dayNumbers[day]), ',') : '*'
var startTime = scalesToZero ? split(workingHours.start, ':') : [ '0', '0' ]
var endTime = scalesToZero ? split(workingHours.end, ':') : [ '0', '0' ]
// KEDA cron: minute hour day-of-month month day-of-week.
var startCron = '${int(startTime[1])} ${int(startTime[0])} * * ${days}'
var endCron = '${int(endTime[1])} ${int(endTime[0])} * * ${days}'

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: identityName
  location: location
  tags: tags
}

resource registry 'Microsoft.ContainerRegistry/registries@2025-04-01' existing = {
  name: registryName
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource secrets 'Microsoft.KeyVault/vaults/secrets@2023-07-01' existing = [for setting in secretSettings: {
  parent: vault
  name: setting.secretName
}]

resource registryGrant 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(registry.id, identity.id, acrPull)
  scope: registry
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', acrPull)
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

// Read on the component's own secrets only, not on the whole vault.
resource secretGrants 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for (setting, index) in secretSettings: {
  name: guid(secrets[index].id, identity.id, keyVaultSecretsUser)
  scope: secrets[index]
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUser)
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}]

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: appName
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identity.id}': {} }
  }
  properties: {
    environmentId: environmentId
    workloadProfileName: 'Consumption'
    configuration: {
      ingress: hasIngress ? { external: false, targetPort: probePort, transport: 'auto', allowInsecure: false } : null
      registries: [ { server: registry.properties.loginServer, identity: identity.id } ]
      secrets: [for setting in secretSettings: {
        name: setting.secretName
        keyVaultUrl: '${vault.properties.vaultUri}secrets/${setting.secretName}'
        identity: identity.id
      }]
    }
    template: {
      containers: [
        {
          name: 'app'
          image: image
          resources: { cpu: json(string(size.cpu)), memory: size.memory }
          env: concat(map(secretSettings, setting => { name: setting.settingName, secretRef: setting.secretName }), plainSettings)
          probes: [
            { type: 'Liveness', httpGet: { path: '/health', port: probePort }, initialDelaySeconds: 5, periodSeconds: 30 }
            { type: 'Readiness', httpGet: { path: '/health', port: probePort }, initialDelaySeconds: 5, periodSeconds: 10 }
          ]
        }
      ]
      scale: {
        minReplicas: scalesToZero ? 0 : 1
        maxReplicas: maxReplicas
        rules: scalesToZero ? [
          {
            name: 'working-hours'
            custom: { type: 'cron', metadata: { timezone: workingHours.timeZone, start: startCron, end: endCron, desiredReplicas: '1' } }
          }
        ] : []
      }
    }
  }
  // The identity must be allowed to pull and read before the app starts.
  dependsOn: [ registryGrant, secretGrants ]
}

output identityPrincipalId string = identity.properties.principalId
output appFqdn string = hasIngress ? app.properties.configuration.ingress.fqdn : ''
