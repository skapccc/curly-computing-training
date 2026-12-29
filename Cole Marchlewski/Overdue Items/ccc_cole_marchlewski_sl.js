/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 *
 * CCC | Cole Marchlewski SL
 * Lab 2: Sales orders pending approval, from customers with an overdue balance.
 * Runs the Lab 1 SuiteQL query with runSuiteQLPaged and shows every row in a native list.
 */
define(['N/query', 'N/ui/serverWidget'], (query, serverWidget) => {

    // runSuiteQL caps at 5,000 rows, so page through everything. 1,000 is the max page size.
    const PAGE_SIZE = 1000;

    const SUITEQL = `
        SELECT
            t.tranid                                            AS so_number,
            TO_CHAR(t.trandate, 'FMMM/FMDD/YYYY')               AS order_date,
            c.companyname                                       AS customer,
            TO_CHAR(t.foreigntotal, 'FM999,999,990.00')         AS order_total,
            TO_CHAR(c.overduebalancesearch, 'FM999,999,990.00') AS overdue_balance,
            TO_CHAR(c.daysoverduesearch)                        AS days_overdue
        FROM transaction t
                 INNER JOIN customer c ON c.id = t.entity
        WHERE t.type = 'SalesOrd'
          AND BUILTIN.DF(t.status) = 'Sales Order : Pending Approval'
          AND c.overduebalancesearch > 0
        ORDER BY c.overduebalancesearch DESC, t.id
    `;

    /**
     * Runs the query page by page and returns every row.
     * @returns {Object[]} mapped result rows
     */
    const getAllRows = () => {
        const rows = [];
        const pagedData = query.runSuiteQLPaged({ query: SUITEQL, pageSize: PAGE_SIZE });

        for (const pageRange of pagedData.pageRanges) {
            const page = pagedData.fetch({ index: pageRange.index });
            rows.push(...page.data.asMappedResults());
        }
        return rows;
    };

    /**
     * @param {Object} context
     * @param {Object} context.request
     * @param {Object} context.response
     */
    const onRequest = (context) => {
        if (context.request.method !== 'GET') {
            return;
        }

        let rows = [];
        try {
            rows = getAllRows();
            log.debug({ title: 'Overdue items row count', details: rows.length });
        } catch (e) {
            log.error({
                title: 'Overdue items Suitelet failed (script customscript_ccc_cole_marchlewski_sl)',
                details: `${e.name}: ${e.message}\n${e.stack}`
            });
            context.response.write(`Query failed: ${e.name}: ${e.message}`);
            return;
        }

        const list = serverWidget.createList({
            title: `Sales orders pending approval, from customers with an overdue balance | ${rows.length} rows`
        });

        const columns = [
            { id: 'so_number', label: 'SO #' },
            { id: 'order_date', label: 'Order date' },
            { id: 'customer', label: 'Customer' },
            { id: 'order_total', label: 'Order total' },
            { id: 'overdue_balance', label: 'Overdue balance' },
            { id: 'days_overdue', label: 'Days overdue' }
        ];
        columns.forEach((col) => {
            list.addColumn({ id: col.id, type: serverWidget.FieldType.TEXT, label: col.label });
        });

        list.addRows({ rows });
        context.response.writePage(list);
    };

    return { onRequest };
});