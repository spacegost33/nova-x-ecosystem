import { collection, s, t, n, d, b, e, r } from '../../core/schema.js';
export default {
    'nf.accounts': collection('Accounts', { type: e('Type', ['Cash', 'Bank', 'Investment', 'Other'], { default: 'Bank' }), opening: n('Opening balance', { min: -1e9 }), currency: e('Currency', ['INR'], { default: 'INR' }) }),
    'nf.transactions': collection('Transactions', { type: e('Type', ['Income', 'Expense', 'Transfer'], { default: 'Expense' }), amount: n('Amount (₹)', { min: 0.01, required: true }), date: d('Date', { required: true }), category: s('Category', { default: 'General' }), account: r('Account', 'nf.accounts', { required: true }), destination: r('Transfer to', 'nf.accounts'), notes: t('Notes'), receipt: r('Receipt', 'cloud.files') }),
    'nf.budgets': collection('Budgets', { category: s('Category', { required: true }), limit: n('Monthly budget (₹)', { min: 1, required: true }) }),
    'nf.savings': collection('Savings goals', { target: n('Target (₹)', { min: 1, required: true }), saved: n('Saved (₹)'), due: d('Target date'), goal: r('Life OS goal', 'lo.goals') }),
    'nf.bills': collection('Bills & subscriptions', { amount: n('Amount (₹)', { min: 0.01, required: true }), due: d('Due date', { required: true }), repeat: e('Repeat', ['None', 'Monthly', 'Yearly'], { default: 'Monthly' }), paid: b('Paid') }),
    'nf.debts': collection('Debt manager', { principal: n('Original principal (₹)', { min: 1, required: true }), outstanding: n('Outstanding (₹)'), rate: n('Annual interest (%)', { max: 100 }), months: n('Remaining months', { min: 1, max: 600, default: 12 }) }),
    'nf.investments': collection('Investment portfolio', { type: e('Asset type', ['Stock', 'Mutual fund', 'Deposit', 'Bond', 'Other'], { default: 'Stock' }), cost: n('Cost (₹)'), value: n('Current value (₹)'), date: d('As of') }),
    'nf.tax': collection('Tax organizer', { year: s('Financial year'), amount: n('Amount (₹)'), category: s('Category'), file: r('Document', 'cloud.files'), notes: t('Notes') }),
};
