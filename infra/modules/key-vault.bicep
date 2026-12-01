// Key vault: Azure RBAC (no access policies), purge protection, and network rules by posture (FR-011, FR-013, RT-05).
// service-restricted: a service endpoint, with the vault firewall limited to the environment's own subnets.
// private: public access off; callers use a private endpoint.
@description('Vault name from the profile.')
param vaultName string
param location string
param tenantId string
param tags object
@allowed([ 'private', 'service-restricted' ])
param posture string
@description('Subnets that may reach the vault through the service endpoint (service-restricted only).')
param allowedSubnetIds array
param workspaceId string
@description('Application Insights whose connection string is kept here as a secret; empty for the mock hub.')
param applicationInsightsName string = ''
param connectionSecretName string = 'appi-connection-string'

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: vaultName
  location: location
  tags: tags
  properties: {
    tenantId: tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
    enablePurgeProtection: true
    publicNetworkAccess: posture == 'private' ? 'Disabled' : 'Enabled'
    networkAcls: {
      defaultAction: 'Deny'
      bypass: 'None'
      virtualNetworkRules: posture == 'private' ? [] : map(allowedSubnetIds, subnetId => { id: subnetId })
    }
  }
}

resource applicationInsights 'Microsoft.Insights/components@2020-02-02' existing = if (!empty(applicationInsightsName)) {
  name: applicationInsightsName
}

// The one secret the components read: no component holds a connection string in a setting (FR-011, AZ-06).
resource connectionSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(applicationInsightsName)) {
  parent: vault
  name: connectionSecretName
  properties: { value: applicationInsights!.properties.ConnectionString }
}

resource diagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: vault
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ], metrics: [ { category: 'AllMetrics', enabled: true } ] }
}

output vaultId string = vault.id
output vaultName string = vault.name
output connectionSecretName string = connectionSecretName
