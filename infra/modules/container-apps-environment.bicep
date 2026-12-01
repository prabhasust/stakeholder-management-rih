// Container Apps environment: workload profiles with the Consumption profile, inside the virtual network, internal only.
// Public network access is off: callers are the entry point (environments) or private endpoints (the mock hub, D-01).
@description('Environment name from the profile.')
param environmentName string
param location string
param tags object
@description('The components subnet, delegated to the Container Apps platform.')
param infrastructureSubnetId string
param workspaceId string

resource managedEnvironment 'Microsoft.App/managedEnvironments@2024-10-02-preview' = {
  name: environmentName
  location: location
  tags: tags
  properties: {
    workloadProfiles: [ { name: 'Consumption', workloadProfileType: 'Consumption' } ]
    vnetConfiguration: { infrastructureSubnetId: infrastructureSubnetId, internal: true }
    // Logs go through a diagnostic setting, so no workspace shared key is needed (local authentication is off).
    appLogsConfiguration: { destination: 'azure-monitor' }
    publicNetworkAccess: 'Disabled'
    zoneRedundant: false
  }
}

resource diagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: managedEnvironment
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ], metrics: [ { category: 'AllMetrics', enabled: true } ] }
}

output environmentId string = managedEnvironment.id
output environmentName string = managedEnvironment.name
output defaultDomain string = managedEnvironment.properties.defaultDomain
output staticIp string = managedEnvironment.properties.staticIp
