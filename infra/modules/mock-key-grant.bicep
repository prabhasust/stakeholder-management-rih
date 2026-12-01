// Hub side of the mock hub link (FR-011, FR-021, D-10, G-07): the one mock key secret, the read grant on that secret
// only for each served component identity, and approval of each pending private endpoint connection from a served
// environment. This is the one cross-boundary grant, and it is made here, by the hub's own deploying identity.
param keyVaultName string
param containerAppsEnvironmentName string
@description('Name of the mock key in the hub vault, from the profile.')
param mockKeyName string
@description('A synthetic key for the mock services. It guards no real data, so a new value on redeploy is harmless.')
@secure()
param mockKeyValue string = newGuid()
@description('Served component identity name to its principal id. A missing identity is a pending grant, not an error.')
param componentPrincipals object
@description('Served environment name to the names of its pending connections on the hub.')
param mockHubConnections object

var keyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var approval = { status: 'Approved', description: 'Approved by the mock hub deployment (F-011)' }

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource hubEnvironment 'Microsoft.App/managedEnvironments@2024-10-02-preview' existing = {
  name: containerAppsEnvironmentName
}

resource mockKey 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: mockKeyName
  properties: { value: mockKeyValue }
}

// Read on this one secret, never on the vault.
resource keyGrants 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for principal in items(componentPrincipals): {
  name: guid(mockKey.id, string(principal.value), keyVaultSecretsUser)
  scope: mockKey
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUser)
    principalId: string(principal.value)
    principalType: 'ServicePrincipal'
  }
}]

resource environmentApprovals 'Microsoft.App/managedEnvironments/privateEndpointConnections@2024-10-02-preview' = [for connection in items(mockHubConnections): {
  parent: hubEnvironment
  name: string(connection.value.containerAppsEnvironment)
  properties: { privateLinkServiceConnectionState: approval }
}]

resource vaultApprovals 'Microsoft.KeyVault/vaults/privateEndpointConnections@2023-07-01' = [for connection in items(mockHubConnections): {
  parent: vault
  name: string(connection.value.keyVault)
  properties: { privateLinkServiceConnectionState: approval }
}]
