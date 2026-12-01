// Network: one virtual network with a components subnet, an entry point subnet (environments only) and a private endpoint
// subnet, each behind its own network security group that denies everything not listed (FR-013, NFR-SEC-N02).
// Route names RT-01 to RT-13 are those of plan "Network routes"; a test compares the allowed names with that list.
@description('Virtual network name from the profile; the subnets and security groups take their names from it.')
param virtualNetworkName string
param location string
@description('IPv4 range from the profile (prefix /16 to /22); each subnet is a /24 inside it.')
param addressSpace string
param tags object
@allowed([ 'private', 'service-restricted' ])
param posture string
@description('True for an environment, which has an entry point subnet; the mock hub has none.')
param withEntryPoint bool
@description('True when this network reaches the mock hub through private endpoints (kind ust-internal).')
param linkedToHub bool
param workspaceId string

var isPrivate = posture == 'private'
var componentsPrefix = cidrSubnet(addressSpace, 24, 0)
var entryPointPrefix = cidrSubnet(addressSpace, 24, 1)
var privateEndpointPrefix = cidrSubnet(addressSpace, 24, 2)
var keyVaultEndpoint = isPrivate ? [] : [ { service: 'Microsoft.KeyVault' } ]

// Platform names for the reachable services are service tags; private endpoint routes point at the private endpoint subnet.
var vaultDestination = isPrivate ? privateEndpointPrefix : 'AzureKeyVault'
var registryDestination = isPrivate ? privateEndpointPrefix : 'AzureContainerRegistry'

var denyInbound = { name: 'RT-deny-all-inbound', properties: { priority: 4096, direction: 'Inbound', access: 'Deny', protocol: '*', sourcePortRange: '*', destinationPortRange: '*', sourceAddressPrefix: '*', destinationAddressPrefix: '*' } }
var denyOutbound = { name: 'RT-deny-all-outbound', properties: { priority: 4096, direction: 'Outbound', access: 'Deny', protocol: '*', sourcePortRange: '*', destinationPortRange: '*', sourceAddressPrefix: '*', destinationAddressPrefix: '*' } }

var componentsInbound = concat(
  withEntryPoint ? [ { name: 'RT-03-entry-point-to-components', properties: { priority: 100, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: entryPointPrefix, destinationAddressPrefix: componentsPrefix } } ] : [],
  [ { name: 'RT-04-components-to-components', properties: { priority: 110, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: componentsPrefix } } ],
  withEntryPoint ? [] : [ { name: 'RT-12-private-link-to-hub', properties: { priority: 120, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: privateEndpointPrefix, destinationAddressPrefix: componentsPrefix } } ],
  [ denyInbound ]
)

var componentsOutbound = concat(
  [
    { name: 'RT-04-components-out', properties: { priority: 100, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: componentsPrefix } }
    { name: 'RT-05-key-vault', properties: { priority: 110, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: vaultDestination } }
    { name: 'RT-06-registry', properties: { priority: 120, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: registryDestination } }
    { name: 'RT-07-azure-monitor', properties: { priority: 130, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: 'AzureMonitor' } }
    { name: 'RT-08-entra-id', properties: { priority: 140, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: 'AzureActiveDirectory' } }
    { name: 'RT-09-platform-images', properties: { priority: 150, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: 'MicrosoftContainerRegistry' } }
    { name: 'RT-09-platform-control', properties: { priority: 151, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: 'AzureFrontDoor.FirstParty' } }
  ],
  linkedToHub ? [
    { name: 'RT-10-mock-hub', properties: { priority: 160, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: privateEndpointPrefix } }
    { name: 'RT-11-mock-hub-key-vault', properties: { priority: 161, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: privateEndpointPrefix } }
  ] : [],
  [ denyOutbound ]
)

var entryPointInbound = [
  { name: 'RT-01-internet-to-entry-point', properties: { priority: 100, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: 'Internet', destinationAddressPrefix: entryPointPrefix } }
  { name: 'RT-02-gateway-manager', properties: { priority: 110, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '65200-65535', sourceAddressPrefix: 'GatewayManager', destinationAddressPrefix: '*' } }
  { name: 'RT-02-load-balancer', properties: { priority: 120, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '65200-65535', sourceAddressPrefix: 'AzureLoadBalancer', destinationAddressPrefix: '*' } }
  denyInbound
]

var entryPointOutbound = [
  { name: 'RT-03-entry-point-out', properties: { priority: 100, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: entryPointPrefix, destinationAddressPrefix: componentsPrefix } }
  { name: 'RT-05-key-vault', properties: { priority: 110, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: entryPointPrefix, destinationAddressPrefix: vaultDestination } }
  { name: 'RT-08-entra-id', properties: { priority: 120, direction: 'Outbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: entryPointPrefix, destinationAddressPrefix: 'AzureActiveDirectory' } }
  denyOutbound
]

var privateEndpointInbound = concat(
  [ { name: 'RT-05-from-components', properties: { priority: 100, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: componentsPrefix, destinationAddressPrefix: privateEndpointPrefix } } ],
  withEntryPoint ? [ { name: 'RT-05-from-entry-point', properties: { priority: 110, direction: 'Inbound', access: 'Allow', protocol: 'Tcp', sourcePortRange: '*', destinationPortRange: '443', sourceAddressPrefix: entryPointPrefix, destinationAddressPrefix: privateEndpointPrefix } } ] : [],
  [ denyInbound ]
)

resource componentsGroup 'Microsoft.Network/networkSecurityGroups@2024-05-01' = {
  name: '${virtualNetworkName}-components'
  location: location
  tags: tags
  properties: { securityRules: concat(componentsInbound, componentsOutbound) }
}

resource entryPointGroup 'Microsoft.Network/networkSecurityGroups@2024-05-01' = if (withEntryPoint) {
  name: '${virtualNetworkName}-entry-point'
  location: location
  tags: tags
  properties: { securityRules: concat(entryPointInbound, entryPointOutbound) }
}

resource privateEndpointGroup 'Microsoft.Network/networkSecurityGroups@2024-05-01' = {
  name: '${virtualNetworkName}-private-endpoints'
  location: location
  tags: tags
  properties: { securityRules: concat(privateEndpointInbound, [ denyOutbound ]) }
}

var componentsSubnet = {
  name: 'components'
  properties: {
    addressPrefix: componentsPrefix
    networkSecurityGroup: { id: componentsGroup.id }
    delegations: [ { name: 'container-apps', properties: { serviceName: 'Microsoft.App/environments' } } ]
    serviceEndpoints: keyVaultEndpoint
  }
}

var privateEndpointSubnet = {
  name: 'private-endpoints'
  properties: {
    addressPrefix: privateEndpointPrefix
    networkSecurityGroup: { id: privateEndpointGroup.id }
    // Enabled, so the group above applies to private endpoint traffic too.
    privateEndpointNetworkPolicies: 'Enabled'
  }
}

resource network 'Microsoft.Network/virtualNetworks@2024-05-01' = {
  name: virtualNetworkName
  location: location
  tags: tags
  properties: {
    addressSpace: { addressPrefixes: [ addressSpace ] }
    subnets: concat(
      [ componentsSubnet ],
      withEntryPoint ? [
        {
          name: 'entry-point'
          properties: {
            addressPrefix: entryPointPrefix
            networkSecurityGroup: { id: entryPointGroup.id }
            serviceEndpoints: keyVaultEndpoint
          }
        }
      ] : [],
      [ privateEndpointSubnet ]
    )
  }
}

// Diagnostics go to this environment's own log store (D-15). A security group has logs only; a network has metrics too.
resource networkDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: network
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ], metrics: [ { category: 'AllMetrics', enabled: true } ] }
}

resource componentsDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: componentsGroup
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ] }
}

resource entryPointDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = if (withEntryPoint) {
  name: 'to-log-store'
  scope: entryPointGroup
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ] }
}

resource privateEndpointDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: privateEndpointGroup
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ] }
}

output virtualNetworkId string = network.id
output componentsSubnetId string = '${network.id}/subnets/components'
output entryPointSubnetId string = '${network.id}/subnets/entry-point'
output privateEndpointSubnetId string = '${network.id}/subnets/private-endpoints'
