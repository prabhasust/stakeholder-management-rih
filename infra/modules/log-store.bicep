// Log store: the Log Analytics workspace that holds this environment's own logs and security events, and, for an
// environment, the workspace-based Application Insights that sends to it (FR-016, D-15, D-23).
// Local authentication is off, so only Entra ID sign-in can send or read.
@description('Workspace name from the profile.')
param workspaceName string
@description('Application Insights name from the profile; empty for the mock hub, which has none.')
param applicationInsightsName string = ''
param location string
param applicationInsightsLocation string = location
@description('Days the workspace keeps data, from the profile (30 to 730).')
param retentionDays int
param tags object

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: workspaceName
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: retentionDays
    features: { disableLocalAuth: true }
    // Azure Monitor ingestion stays on its public endpoint with Entra ID sign-in (PD-03, D-14).
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

resource applicationInsights 'Microsoft.Insights/components@2020-02-02' = if (!empty(applicationInsightsName)) {
  name: applicationInsightsName
  location: applicationInsightsLocation
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: workspace.id
    DisableLocalAuth: true
    IngestionMode: 'LogAnalytics'
  }
}

output workspaceId string = workspace.id
output workspaceName string = workspace.name
