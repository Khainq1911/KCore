"use client";

import { Empty, Pagination, Spin, Table } from 'antd';
import type { TableProps } from 'antd';
import type { ColumnType, ColumnsType } from 'antd/es/table';
import type { ReactNode } from 'react';
import RecordCard from './RecordCard';
import ListViewSwitch, { useListView } from './ListViewSwitch';

function leafColumns<T extends object>(columns: ColumnsType<T>): ColumnType<T>[] {
    return columns.flatMap(column => 'children' in column ? leafColumns(column.children) : [column]);
}

/** Reuse the table's field renderers and actions in cards, including permission checks. */
export default function ListTable<T extends object>(props: TableProps<T> & {
    renderCard?: (record: T, index: number) => ReactNode;
    listTitle?: ReactNode;
    headerExtra?: ReactNode;
}) {
    const [view, setView] = useListView();
    const { renderCard, listTitle = 'Danh sách dữ liệu', headerExtra, columns = [], dataSource = [], pagination = {}, loading, rowKey = 'key', locale } = props;
    const tableProps = { ...props };
    delete tableProps.renderCard;
    delete tableProps.listTitle;
    delete tableProps.headerExtra;
    const fields = leafColumns(columns).filter(column => !column.hidden);
    const current = pagination ? pagination.current ?? 1 : 1;
    const pageSize = pagination ? pagination.pageSize ?? 10 : dataSource.length;
    // Ant Table accepts both a full local collection and an already paginated API result.
    const rows = pagination && dataSource.length > pageSize
        ? dataSource.slice((current - 1) * pageSize, current * pageSize)
        : dataSource;
    const spinning = typeof loading === 'object' ? loading.spinning : loading;
    const emptyText = typeof locale?.emptyText === 'function' ? locale.emptyText() : locale?.emptyText;

    return <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="m-0 min-w-0 font-semibold text-foreground">{listTitle}</h2>
            <div className="flex shrink-0 items-center gap-3">
                {headerExtra && <div className="hidden sm:block">{headerExtra}</div>}
                <ListViewSwitch value={view} onChange={setView} />
            </div>
        </div>
        {headerExtra && <div className="mb-3 sm:hidden">{headerExtra}</div>}
        {view === 'table' ? <Table<T> {...tableProps} /> : <Spin {...(typeof loading === 'object' ? loading : {})} spinning={!!spinning}>
            {rows.length === 0 ? <div className="py-8"><Empty description={emptyText ?? 'Không có dữ liệu'} /></div> :
                <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
                    {rows.map((record, index) => {
                        const key = typeof rowKey === 'function' ? rowKey(record) : String(record[rowKey as keyof T]);
                        if (renderCard) return <div key={key} className="min-w-0">{renderCard(record, index)}</div>;
                        const cells = fields.filter(column => column.key !== 'index').map(column => {
                            const path = Array.isArray(column.dataIndex) ? column.dataIndex : [column.dataIndex];
                            const value = path.reduce<unknown>((item, key) =>
                                item != null && key != null ? (item as Record<string, unknown>)[String(key)] : undefined, record);
                            const rendered = column.render ? column.render(value, record, index) : value;
                            const content = rendered && typeof rendered === 'object' && 'children' in rendered ? rendered.children : rendered;
                            return { key: String(column.key ?? column.dataIndex ?? (column.title === 'Thao tác' ? 'action' : '')), content: content as ReactNode };
                        });
                        const find = (keys: string[]) => keys.map(key => cells.find(cell => cell.key === key)).find(Boolean);
                        const actions = cells.filter(cell => /actions?/.test(cell.key));
                        const title = find(['name', 'card_name', 'full_name', 'email']) ?? cells.find(cell => !actions.includes(cell));
                        const value = find(['amount', 'balance', 'current_balance', 'amount_limit', 'target_amount', 'credit_limit']);
                        const status = find(['status', 'is_active']);
                        const code = find(['code', 'bank_code']);
                        const date = find(['created_at', 'date']);
                        const reserved = [title, value, status, code, date, ...actions];
                        const secondary = cells.filter(cell => !reserved.includes(cell) && cell.content != null);
                        return <RecordCard key={key} title={title?.content} value={value?.content} status={status?.content}
                            code={code?.content} date={date?.content}
                            subtitle={secondary.length ? secondary.map((cell, i) => <span key={cell.key || i}>{i > 0 && ' · '}{cell.content}</span>) : undefined}
                            actions={actions.length ? actions.map((cell, i) => <span key={cell.key || i}>{cell.content}</span>) : undefined} />;
                    })}
                </div>}
            {pagination !== false && pagination && <div className="mt-4 flex justify-end overflow-x-auto">
                <Pagination {...pagination} current={current} pageSize={pageSize} total={pagination.total ?? dataSource.length} />
            </div>}
        </Spin>}
    </div>;
}
