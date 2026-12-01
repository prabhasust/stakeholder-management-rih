// People's access to the hosting: read only, to groups, never to a person (FR-018, FR-016, D-09, D-16).
//   readers          Reader on the resource group.
//   securityReaders  Log Analytics Reader on this environment's log store only, not the resource group.
//   elevation groups nothing here: a person makes their eligible, time-limited assignment in the tenant.
param readers array
param securityReaders array
param logStoreName string

var reader = 'acdd72a7-3385-48ef-bd42-f606fba81ae7'
var logAnalyticsReader = '73c42c96-874c-492b-b04d-ab87d138a893'

resource logStore 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = {
  name: logStoreName
}

resource readerGrants 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for group in readers: {
  name: guid(resourceGroup().id, group, reader)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', reader)
    principalId: group
    principalType: 'Group'
  }
}]

resource securityReaderGrants 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for group in securityReaders: {
  name: guid(logStore.id, group, logAnalyticsReader)
  scope: logStore
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', logAnalyticsReader)
    principalId: group
    principalType: 'Group'
  }
}]
