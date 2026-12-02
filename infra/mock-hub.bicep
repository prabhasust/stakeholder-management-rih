// The shared mock hub (kind ust-internal only): the F-002 mock package in its own resource group, reached only through
// private endpoints that this deployment approves. No public IP, no entry point (FR-021, D-01, ADR-006).
// Every value comes from the parameters file that `npm run hosting:describe` writes; nothing specific to the hub is written here.
// A person previews and deploys it, twice: once for the hub, and again when the served components' principals exist (two-pass hub).
targetScope = 'subscription'

@description('The mock hub item of the profile, with its named references resolved to their values.')
param mockHub object
@allowed([ 'ust-internal' ])
param profileKind string
param tenantId string
param subscriptionId string
param tags object
param recovery bool
@allowed([ 'ServicePrincipal' ])
param deployingIdentityKind string
@description('The mock package image reference: mockHub.')
param artefacts object
@description('Served component identity name to principal id; only the entries supplied so far.')
param componentPrincipals object = {}
@description('Served environment name to its pending connection names on the hub; only the entries supplied so far.')
param mockHubConnections object = {}

var names = mockHub.resourceNames
var sizes = mockHub.resourceSizes
var posture = mockHub.networkPosture
var isPrivate = posture == 'private'
var primary = mockHub.primaryRegion

var regionOf = {
  keyVault: mockHub.?resourceRegions.?keyVault ?? primary
  containerRegistry: mockHub.?resourceRegions.?containerRegistry ?? primary
  logStore: mockHub.?resourceRegions.?logStore ?? primary
}

var vaultZone = 'privatelink.vaultcore.azure.net'
var registryZone = 'privatelink.azurecr.io'
var privateZones = [ vaultZone, registryZone ]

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
    location: regionOf.logStore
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
    addressSpace: mockHub.addressSpace
    tags: tags
    posture: posture
    withEntryPoint: false
    linkedToHub: false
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
    allowedSubnetIds: [ network.outputs.componentsSubnetId ]
    workspaceId: logStore.outputs.workspaceId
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

// The mock key and the one cross-boundary grant (G-07), and the approval of each pending connection from a served environment.
module mockKey 'modules/mock-key-grant.bicep' = {
  scope: group
  name: 'mock-key-grant'
  params: {
    keyVaultName: keyVault.outputs.vaultName
    containerAppsEnvironmentName: containerAppsEnvironment.outputs.environmentName
    mockKeyName: mockHub.mockKeyName
    componentPrincipals: componentPrincipals
    mockHubConnections: mockHubConnections
  }
}

module hub 'modules/component.bicep' = {
  scope: group
  name: 'mock-hub'
  params: {
    appName: names.mockHub
    identityName: names.mockHubIdentity
    location: primary
    tags: tags
    environmentId: containerAppsEnvironment.outputs.environmentId
    registryName: registry.outputs.registryName
    keyVaultName: keyVault.outputs.vaultName
    secretSettings: [ { settingName: 'MOCK_KEY', secretName: mockHub.mockKeyName } ]
    image: artefacts.mockHub
    size: sizes.mockHub
    maxReplicas: sizes.maxReplicas
    hasIngress: true
    workingHours: mockHub.workingHours
  }
  dependsOn: [ mockKey ]
}

// Private posture only: private DNS and private endpoints for the hub's own vault and registry.
module privateDns 'modules/private-dns.bicep' = if (isPrivate) {
  scope: group
  name: 'private-dns'
  params: {
    zoneNames: privateZones
    virtualNetworkId: network.outputs.virtualNetworkId
    tags: tags
  }
}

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
    zoneId: privateDns!.outputs.zoneIds[vaultZone]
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
    zoneId: privateDns!.outputs.zoneIds[registryZone]
  }
}

module peopleAccess 'modules/people-access.bicep' = {
  scope: group
  name: 'people-access'
  params: {
    readers: mockHub.accessGroups.readers
    securityReaders: mockHub.accessGroups.securityReaders
    logStoreName: names.logStore
  }
  dependsOn: [ logStore ]
}

module deployingIdentityRights 'modules/deploying-identity-rights.bicep' = {
  scope: group
  name: 'deploying-identity-rights'
  params: {
    principalId: mockHub.deployingIdentity
    principalKind: deployingIdentityKind
  }
}

module budget 'modules/budget.bicep' = {
  scope: group
  name: 'budget'
  params: {
    budgetName: '${names.resourceGroup}-monthly'
    monthlyAmount: mockHub.budget.monthlyAmount
    recipients: mockHub.budget.alertRecipients
  }
}

output resourceGroupName string = group.name
output hubEnvironmentName string = containerAppsEnvironment.outputs.environmentName
output described object = { profileKind: profileKind, subscriptionId: subscriptionId, recovery: recovery }
