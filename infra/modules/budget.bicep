// Monthly budget for the resource group: a notification at 70% of the forecast and one at 90% of the actual cost, to the
// owning organisation's recipients (FR-010, FR-015, D-19). An Azure budget has no currency property: it is in the
// billing account's currency, so AUD is confirmed at the budget alert check (S-07).
param budgetName string
@description('Monthly amount from the profile.')
param monthlyAmount int
@description('Mailbox addresses of the budget recipients, resolved from their named references.')
param recipients array
@description('First day of the current month; set by the deployment, never by hand.')
param startDate string = utcNow('yyyy-MM-01')

resource budget 'Microsoft.Consumption/budgets@2023-05-01' = {
  name: budgetName
  properties: {
    category: 'Cost'
    amount: monthlyAmount
    timeGrain: 'Monthly'
    timePeriod: { startDate: startDate }
    notifications: {
      forecastAt70: { enabled: true, operator: 'GreaterThan', threshold: 70, thresholdType: 'Forecasted', contactEmails: recipients }
      actualAt90: { enabled: true, operator: 'GreaterThan', threshold: 90, thresholdType: 'Actual', contactEmails: recipients }
    }
  }
}
