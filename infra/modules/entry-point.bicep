// The one published entry point: a regional Application Gateway v2 with one public IP (FR-012, ADR-002).
// TLS 1.2 at least, HTTPS to the back ends, path routing `/api/*` to the backend-for-frontend. It rewrites no header,
// so the web app's content security policy passes through untouched (A-04).
// Described only after a person imports the certificate into the vault (PD-10), so the certificate secret exists.
@description('Gateway name from the profile.')
param gatewayName string
param publicIpName string
param identityName string
param location string
param tags object
param subnetId string
@allowed([ 'Standard_v2', 'WAF_v2' ])
param tier string
param maxCapacity int
@description('Host name of the entry point, resolved from its named reference.')
param hostName string
param keyVaultName string
@description('Name of the certificate a person imported into the vault.')
param certificateName string
param webAppFqdn string
param bffFqdn string
param workspaceId string

var keyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var gatewayId = resourceId('Microsoft.Network/applicationGateways', gatewayName)

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: identityName
  location: location
  tags: tags
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource certificate 'Microsoft.KeyVault/vaults/secrets@2023-07-01' existing = {
  parent: vault
  name: certificateName
}

// G-03: the gateway reads the one certificate, nothing else in the vault.
resource certificateGrant 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(certificate.id, identity.id, keyVaultSecretsUser)
  scope: certificate
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUser)
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource publicIp 'Microsoft.Network/publicIPAddresses@2024-05-01' = {
  name: publicIpName
  location: location
  tags: tags
  sku: { name: 'Standard' }
  properties: { publicIPAllocationMethod: 'Static' }
}

resource gateway 'Microsoft.Network/applicationGateways@2024-05-01' = {
  name: gatewayName
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identity.id}': {} }
  }
  properties: {
    sku: { name: tier, tier: tier }
    autoscaleConfiguration: { minCapacity: 1, maxCapacity: maxCapacity }
    gatewayIPConfigurations: [ { name: 'gateway-ip', properties: { subnet: { id: subnetId } } } ]
    frontendIPConfigurations: [ { name: 'public', properties: { publicIPAddress: { id: publicIp.id } } } ]
    frontendPorts: [ { name: 'https', properties: { port: 443 } } ]
    sslCertificates: [ { name: 'entry-point', properties: { keyVaultSecretId: certificate.properties.secretUri } } ]
    sslPolicy: {
      policyType: 'Custom'
      minProtocolVersion: 'TLSv1_2'
      cipherSuites: [ 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384', 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256' ]
    }
    httpListeners: [
      {
        name: 'https'
        properties: {
          frontendIPConfiguration: { id: '${gatewayId}/frontendIPConfigurations/public' }
          frontendPort: { id: '${gatewayId}/frontendPorts/https' }
          protocol: 'Https'
          sslCertificate: { id: '${gatewayId}/sslCertificates/entry-point' }
          hostName: hostName
        }
      }
    ]
    backendAddressPools: [
      { name: 'web-app', properties: { backendAddresses: [ { fqdn: webAppFqdn } ] } }
      { name: 'bff', properties: { backendAddresses: [ { fqdn: bffFqdn } ] } }
    ]
    probes: [
      { name: 'health', properties: { protocol: 'Https', path: '/health', interval: 30, timeout: 30, unhealthyThreshold: 3, pickHostNameFromBackendHttpSettings: true } }
    ]
    backendHttpSettingsCollection: [
      {
        name: 'https-backend'
        properties: {
          port: 443
          protocol: 'Https'
          pickHostNameFromBackendAddress: true
          requestTimeout: 30
          probe: { id: '${gatewayId}/probes/health' }
        }
      }
    ]
    urlPathMaps: [
      {
        name: 'paths'
        properties: {
          defaultBackendAddressPool: { id: '${gatewayId}/backendAddressPools/web-app' }
          defaultBackendHttpSettings: { id: '${gatewayId}/backendHttpSettingsCollection/https-backend' }
          pathRules: [
            {
              name: 'api'
              properties: {
                paths: [ '/api/*' ]
                backendAddressPool: { id: '${gatewayId}/backendAddressPools/bff' }
                backendHttpSettings: { id: '${gatewayId}/backendHttpSettingsCollection/https-backend' }
              }
            }
          ]
        }
      }
    ]
    requestRoutingRules: [
      {
        name: 'path-routing'
        properties: {
          ruleType: 'PathBasedRouting'
          priority: 100
          httpListener: { id: '${gatewayId}/httpListeners/https' }
          urlPathMap: { id: '${gatewayId}/urlPathMaps/paths' }
        }
      }
    ]
    webApplicationFirewallConfiguration: tier == 'WAF_v2' ? { enabled: true, firewallMode: 'Prevention', ruleSetType: 'OWASP', ruleSetVersion: '3.2' } : null
  }
  dependsOn: [ certificateGrant ]
}

resource gatewayDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: gateway
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ], metrics: [ { category: 'AllMetrics', enabled: true } ] }
}

resource publicIpDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-store'
  scope: publicIp
  properties: { workspaceId: workspaceId, logs: [ { categoryGroup: 'allLogs', enabled: true } ], metrics: [ { category: 'AllMetrics', enabled: true } ] }
}

output publicIpId string = publicIp.id
