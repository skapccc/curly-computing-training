/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/query'], (query) => {

    const SQL = `
        SELECT t.tranid AS so_number,
               t.trandate AS order_date,
               c.companyname AS customer,
               t.foreigntotal AS order_total,
               c.overduebalancesearch AS overdue_balance,
               c.daysoverduesearch AS days_overdue
        FROM transaction t
        INNER JOIN customer c ON c.id = t.entity
        WHERE t.type = 'SalesOrd'
          AND BUILTIN.DF(t.status) LIKE '%Pending Approval%'
          AND c.overduebalancesearch > 0
        ORDER BY c.overduebalancesearch DESC, t.id`;

    const esc = (v) => String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const onRequest = (context) => {
        if (context.request.method !== 'GET') return;

        const paged = query.runSuiteQLPaged({ query: SQL, pageSize: 1000 });
        const rows = [];
        paged.pageRanges.forEach((range) => {
            paged.fetch({ index: range.index }).data.asMappedResults()
                .forEach((r) => rows.push(r));
        });

        const body = rows.map((r) => `
            <tr>
                <td>${esc(r.so_number)}</td>
                <td>${esc(r.order_date)}</td>
                <td>${esc(r.customer)}</td>
                <td style="text-align:right">${esc(r.order_total)}</td>
                <td style="text-align:right">${esc(r.overdue_balance)}</td>
                <td style="text-align:right">${esc(r.days_overdue)}</td>
            </tr>`).join('');

        context.response.write(`
            <h2>Sales orders pending approval, customers with an overdue balance (${rows.length} rows)</h2>
            <table border="1" cellpadding="6" style="border-collapse:collapse">
                <tr>
                    <th>SO #</th><th>Order date</th><th>Customer</th>
                    <th>Order total</th><th>Overdue balance</th><th>Days overdue</th>
                </tr>
                ${body}
            </table>`);
    };

    return { onRequest };
});