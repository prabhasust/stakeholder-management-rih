// Environment side of the mock hub link: two private endpoints in this environment's private endpoint subnet, one to the
// hub's Container Apps environment and one to the hub's key vault (FR-021, D-01, ADR-006). The environment holds no
// right on the hub: the hub's own deployment approves the connections and grants the mock key (D-10).
param namePrefix string
param location string
param tags object
param subnetId string
param hubEnvironmentId string
param hubKeyVaultId string
param environmentZoneId string
param vaultZoneId string

module hubEnvironmentEndpoint 'private-endpoint.bicep' = {
  name: '${namePrefix}-hub-environment'
  params: {
    endpointName: '${namePrefix}-hub-environment'
    location: location
    tags: tags
    subnetId: subnetId
    serviceId: hubEnvironmentId
    groupId: 'managedEnvironments'
    zoneId: environmentZoneId
    manual: true
  }
}

module hubVaultEndpoint 'private-endpoint.bicep' = {
  name: '${namePrefix}-hub-vault'
  params: {
    endpointName: '${namePrefix}-hub-vault'
    location: location
    tags: tags
    subnetId: subnetId
    serviceId: hubKeyVaultId
    groupId: 'vault'
    zoneId: vaultZoneId
    manual: true
  }
}
