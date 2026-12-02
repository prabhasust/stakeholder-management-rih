// Container registry: container images only (no business records). Admin user and anonymous pull are off, so only
// Entra ID sign-in pulls (FR-011, AZ-05). The private posture needs the Premium size for a private endpoint (research R-06).
@description('Registry name from the profile.')
param registryName string
param location string
param tags object
@allowed([ 'Basic', 'Standard', 'Premium' ])
param registrySize string
@allowed([ 'private', 'service-restricted' ])
param posture string
param workspaceId string

resource registry 'Microsoft.ContainerRegistry/registries@2025-04-01' = {
  name: registryName
  location: location
  tags: tags
  sku: { name: registrySize }
  properties: {
    adminUserEnabled: false
    anonymousPullEnabled: false
    publicNetworkAccess: posture == 'private' ? 'Disabled' : 'Enabled'
  }
}

resource diagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: registry
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ], metrics: [ { category: 'AllMetrics', enabled: true } ] }
}

output registryId string = registry.id
output registryName string = registry.name
