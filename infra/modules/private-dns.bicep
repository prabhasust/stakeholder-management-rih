// Private DNS zones and one link per zone, by kind and posture (FR-013, ADR-006, research R-14).
// A zone holds names only, no hub data, so its location is `global` (PD-02, D-14).
@description('Zones to create, each linked to the virtual network.')
param zoneNames array
param virtualNetworkId string
param tags object
@description('Zone that answers for the Container Apps environment default domain; empty when there is none to add.')
param wildcardZoneName string = ''
@description('Static internal IP of the Container Apps environment, for the wildcard record.')
param wildcardIp string = ''

resource zones 'Microsoft.Network/privateDnsZones@2020-06-01' = [for name in zoneNames: {
  name: name
  location: 'global'
  tags: tags
}]

resource links 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2020-06-01' = [for (name, index) in zoneNames: {
  parent: zones[index]
  name: 'link'
  location: 'global'
  tags: tags
  properties: { virtualNetwork: { id: virtualNetworkId }, registrationEnabled: false }
}]

// The entry point reaches the internal back ends by name, so the default domain needs a wildcard answer.
resource wildcard 'Microsoft.Network/privateDnsZones/A@2020-06-01' = if (!empty(wildcardZoneName)) {
  name: '${wildcardZoneName}/*'
  properties: { ttl: 3600, aRecords: [ { ipv4Address: wildcardIp } ] }
  dependsOn: [ zones ]
}

output zoneIds object = toObject(zoneNames, name => name, name => resourceId('Microsoft.Network/privateDnsZones', name))
