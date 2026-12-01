// One private endpoint with its private DNS zone group. A request to a service in another subscription (the mock hub)
// is `manual`: the owner of that service approves it (ADR-006).
param endpointName string
param location string
param tags object
param subnetId string
@description('Resource id of the service the endpoint connects to.')
param serviceId string
@description('Sub-resource of the service, for example vault, registry or managedEnvironments.')
param groupId string
param zoneId string
param manual bool = false

resource endpoint 'Microsoft.Network/privateEndpoints@2024-05-01' = {
  name: endpointName
  location: location
  tags: tags
  properties: {
    subnet: { id: subnetId }
    privateLinkServiceConnections: manual ? [] : [ { name: endpointName, properties: { privateLinkServiceId: serviceId, groupIds: [ groupId ] } } ]
    manualPrivateLinkServiceConnections: manual ? [ { name: endpointName, properties: { privateLinkServiceId: serviceId, groupIds: [ groupId ], requestMessage: 'Mock hub link (F-011)' } } ] : []
  }
}

resource zoneGroup 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2024-05-01' = {
  parent: endpoint
  name: 'default'
  properties: { privateDnsZoneConfigs: [ { name: 'zone', properties: { privateDnsZoneId: zoneId } } ] }
}
