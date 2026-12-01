// One environment: its own resource group and everything the web app, the backend-for-frontend and the background
// service need to run (FR-001, FR-009). Every value comes from the parameters file that `npm run hosting:describe`
// writes from the profile; nothing specific to an environment is written here (FR-002, ADR-003).
// A person previews and deploys it. No agent applies it (FR-023).
targetScope = 'subscription'

@description('The environment item of the profile, with its named references resolved to their values.')
param environment object
@allowed([ 'ust-internal', 'client' ])
param profileKind string
param tenantId string
param subscriptionId string
@description('owner, environment, cost-centre, feature and core-or-client (FR-014).')
param tags object
@description('True when this is a redeploy into the recovery region; the region and three names are already swapped in.')
param recovery bool
@description('True only after a person imported the entry point certificate into the vault (PD-10).')
param entryPointEnabled bool
@allowed([ 'ServicePrincipal' ])
param deployingIdentityKind string
@description('Image references: webApp, bff and backgroundService.')
param artefacts object
@description('Resource ids of the mock hub\'s Container Apps environment and key vault; given only for kind ust-internal.')
param mockHubLink object = {}

var names = environment.resourceNames
var sizes = environment.resourceSizes
var posture = environment.networkPosture
var isPrivate = posture == 'private'
var linkedToHub = profileKind == 'ust-internal' && !empty(mockHubLink)
var primary = environment.primaryRegion
var workingHours = environment.?workingHours ?? {}

// A region set for one resource wins over the environment's own (FR-006).
var regionOf = {
  keyVault: environment.?resourceRegions.?keyVault ?? primary
  containerRegistry: environment.?resourceRegions.?containerRegistry ?? primary
  logStore: environment.?resourceRegions.?logStore ?? primary
  applicationInsights: environment.?resourceRegions.?applicationInsights ?? primary
}

var vaultZone = 'privatelink.vaultcore.azure.net'
var registryZone = 'privatelink.azurecr.io'
var hubEnvironmentZone = 'privatelink.${primary}.azurecontainerapps.io'
var privateZones = concat(
  linkedToHub || isPrivate ? [ vaultZone ] : [],
  isPrivate ? [ registryZone ] : [],
  linkedToHub ? [ hubEnvironmentZone ] : []
)

// Setting for the components: where security events go (D-08, D-11). F-008 sends them; this only passes the destination.
var plainSettings = [ { name: 'SECURITY_EVENT_DESTINATION', value: environment.securityEventDestination } ]
var connectionSettings = [ { settingName: 'APPLICATIONINSIGHTS_CONNECTION_STRING', secretName: 'appi-connection-string' } ]

resource group 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: names.resourceGroup
  location: primary
  tags: tags
}

module logStore 'modules/log-store.bicep' = {
  scope: group
  name: 'log-store'
  params: {
    workspaceName: names.logStore
    applicationInsightsName: names.applicationInsights
    location: regionOf.logStore
    applicationInsightsLocation: regionOf.applicationInsights
    retentionDays: sizes.logStoreRetentionDays
    tags: tags
  }
}

module network 'modules/network.bicep' = {
  scope: group
  name: 'network'
  params: {
    virtualNetworkName: names.virtualNetwork
    location: primary
    addressSpace: environment.addressSpace
    tags: tags
    posture: posture
    withEntryPoint: true
    linkedToHub: linkedToHub
    workspaceId: logStore.outputs.workspaceId
  }
}

module keyVault 'modules/key-vault.bicep' = {
  scope: group
  name: 'key-vault'
  params: {
    vaultName: names.keyVault
    location: regionOf.keyVault
    tenantId: tenantId
    tags: tags
    posture: posture
    allowedSubnetIds: [ network.outputs.componentsSubnetId, network.outputs.entryPointSubnetId ]
    workspaceId: logStore.outputs.workspaceId
    applicationInsightsName: names.applicationInsights
  }
}

module registry 'modules/container-registry.bicep' = {
  scope: group
  name: 'container-registry'
  params: {
    registryName: names.containerRegistry
    location: regionOf.containerRegistry
    tags: tags
    registrySize: sizes.containerRegistry
    posture: posture
    workspaceId: logStore.outputs.workspaceId
  }
}

module containerAppsEnvironment 'modules/container-apps-environment.bicep' = {
  scope: group
  name: 'container-apps-environment'
  params: {
    environmentName: names.containerAppsEnvironment
    location: primary
    tags: tags
    infrastructureSubnetId: network.outputs.componentsSubnetId
    workspaceId: logStore.outputs.workspaceId
  }
}

// The default-domain zone lets the entry point resolve its internal back ends by name (R-14); the others follow the kind and posture.
module privateDns 'modules/private-dns.bicep' = {
  scope: group
  name: 'private-dns'
  params: {
    zoneNames: concat([ containerAppsEnvironment.outputs.defaultDomain ], privateZones)
    virtualNetworkId: network.outputs.virtualNetworkId
    tags: tags
    wildcardZoneName: containerAppsEnvironment.outputs.defaultDomain
    wildcardIp: containerAppsEnvironment.outputs.staticIp
  }
}

module webApp 'modules/component.bicep' = {
  scope: group
  name: 'web-app'
  params: {
    appName: names.webApp
    identityName: names.webAppIdentity
    location: primary
    tags: tags
    environmentId: containerAppsEnvironment.outputs.environmentId
    registryName: registry.outputs.registryName
    keyVaultName: keyVault.outputs.vaultName
    secretSettings: connectionSettings
    plainSettings: plainSettings
    image: artefacts.webApp
    size: sizes.webApp
    maxReplicas: sizes.maxReplicas
    hasIngress: true
    workingHours: workingHours
  }
}

module bff 'modules/component.bicep' = {
  scope: group
  name: 'bff'
  params: {
    appName: names.bff
    identityName: names.bffIdentity
    location: primary
    tags: tags
    environmentId: containerAppsEnvironment.outputs.environmentId
    registryName: registry.outputs.registryName
    keyVaultName: keyVault.outputs.vaultName
    secretSettings: connectionSettings
    plainSettings: plainSettings
    image: artefacts.bff
    size: sizes.bff
    maxReplicas: sizes.maxReplicas
    hasIngress: true
    workingHours: workingHours
  }
}

module backgroundService 'modules/component.bicep' = {
  scope: group
  name: 'background-service'
  params: {
    appName: names.backgroundService
    identityName: names.backgroundServiceIdentity
    location: primary
    tags: tags
    environmentId: containerAppsEnvironment.outputs.environmentId
    registryName: registry.outputs.registryName
    keyVaultName: keyVault.outputs.vaultName
    secretSettings: connectionSettings
    plainSettings: plainSettings
    image: artefacts.backgroundService
    size: sizes.backgroundService
    maxReplicas: sizes.maxReplicas
    hasIngress: false
    workingHours: workingHours
  }
}

// Second pass only: the certificate exists in the vault (PD-10).
module entryPoint 'modules/entry-point.bicep' = if (entryPointEnabled) {
  scope: group
  name: 'entry-point'
  params: {
    gatewayName: names.entryPoint
    publicIpName: names.entryPointPublicIp
    identityName: names.entryPointIdentity
    location: primary
    tags: tags
    subnetId: network.outputs.entryPointSubnetId
    tier: sizes.entryPointTier
    maxCapacity: sizes.entryPointMaxCapacity
    hostName: environment.entryPoint.hostName
    keyVaultName: keyVault.outputs.vaultName
    certificateName: environment.entryPoint.certificateName
    webAppFqdn: webApp.outputs.appFqdn
    bffFqdn: bff.outputs.appFqdn
    workspaceId: logStore.outputs.workspaceId
  }
}

// Private endpoints to this environment's own vault and registry, for the private posture only.
module vaultEndpoint 'modules/private-endpoint.bicep' = if (isPrivate) {
  scope: group
  name: 'vault-endpoint'
  params: {
    endpointName: '${names.virtualNetwork}-vault'
    location: primary
    tags: tags
    subnetId: network.outputs.privateEndpointSubnetId
    serviceId: keyVault.outputs.vaultId
    groupId: 'vault'
    zoneId: privateDns.outputs.zoneIds[vaultZone]
  }
}

module registryEndpoint 'modules/private-endpoint.bicep' = if (isPrivate) {
  scope: group
  name: 'registry-endpoint'
  params: {
    endpointName: '${names.virtualNetwork}-registry'
    location: primary
    tags: tags
    subnetId: network.outputs.privateEndpointSubnetId
    serviceId: registry.outputs.registryId
    groupId: 'registry'
    zoneId: privateDns.outputs.zoneIds[registryZone]
  }
}

// Kind ust-internal only: the environment side of the mock hub link (FR-021).
module mockHubConnection 'modules/mock-hub-link.bicep' = if (linkedToHub) {
  scope: group
  name: 'mock-hub-link'
  params: {
    namePrefix: names.virtualNetwork
    location: primary
    tags: tags
    subnetId: network.outputs.privateEndpointSubnetId
    hubEnvironmentId: mockHubLink.containerAppsEnvironmentId
    hubKeyVaultId: mockHubLink.keyVaultId
    environmentZoneId: privateDns.outputs.zoneIds[hubEnvironmentZone]
    vaultZoneId: privateDns.outputs.zoneIds[vaultZone]
  }
}

module peopleAccess 'modules/people-access.bicep' = {
  scope: group
  name: 'people-access'
  params: {
    readers: environment.accessGroups.readers
    securityReaders: environment.accessGroups.securityReaders
    logStoreName: names.logStore
  }
  dependsOn: [ logStore ]
}

module deployingIdentityRights 'modules/deploying-identity-rights.bicep' = {
  scope: group
  name: 'deploying-identity-rights'
  params: {
    principalId: environment.deployingIdentity
    principalKind: deployingIdentityKind
  }
}

module budget 'modules/budget.bicep' = {
  scope: group
  name: 'budget'
  params: {
    budgetName: '${names.resourceGroup}-monthly'
    monthlyAmount: environment.budget.monthlyAmount
    recipients: environment.budget.alertRecipients
  }
}

output resourceGroupName string = group.name
output described object = { profileKind: profileKind, subscriptionId: subscriptionId, recovery: recovery }
