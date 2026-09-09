"use client";

import { useEffect, useState } from 'react';
import { DeleteOutlined, EditOutlined, MoreOutlined, PlusOutlined, SearchOutlined, UndoOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Dropdown, Form, Input, Modal, Select, Table, Tag } from 'antd';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';

type DocumentType = { id: string; name: string; code: string; status: string; description?: string; created_at?: string };

export default function DocumentTypesPage() {
  const { token } = useAuth(); const { message } = App.useApp(); const queryClient = useQueryClient();
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1); const [limit, setLimit] = useState(10);
  const [modal, setModal] = useState(false); const [editing, setEditing] = useState<DocumentType | null>(null);
  const query = useQuery({ queryKey: ['documentTypes', token, search, status, page, limit], queryFn: () => apiService.getDocumentTypes(token!), enabled: !!token });
  const allTypes: DocumentType[] = query.data?.data?.items || [];
  const filtered = allTypes.filter(t => (!status || t.status === status) && (!search || `${t.name} ${t.code}`.toLowerCase().includes(search.toLowerCase())));
  const remove = useMutation({ mutationFn: (id: string) => apiService.deleteDocumentType(token!, id), onSuccess: () => { message.success('Xóa loại tài liệu thành công'); queryClient.invalidateQueries({ queryKey: ['documentTypes'] }); }, onError: (e: any) => message.error(e.message) });
  const actions = (record: DocumentType): MenuProps['items'] => [{ key: 'edit', icon: <EditOutlined />, label: 'Chỉnh sửa', onClick: () => { setEditing(record); setModal(true); } }, { key: 'delete', danger: true, icon: <DeleteOutlined />, label: 'Xóa', onClick: () => Modal.confirm({ title: 'Xóa loại tài liệu?', content: `Bạn có chắc muốn xóa “${record.name}”?`, okText: 'Xóa', okType: 'danger', cancelText: 'Hủy', onOk: () => remove.mutate(record.id) }) }];
  const columns: ColumnsType<DocumentType> = [{ title: 'Mã', dataIndex: 'code', render: (v) => <span className="font-mono">{v}</span> }, { title: 'Tên loại tài liệu', dataIndex: 'name', render: (v) => <span className="font-medium">{v}</span> }, { title: 'Mô tả', dataIndex: 'description', render: (v) => v || '—' }, { title: 'Trạng thái', dataIndex: 'status', render: (v) => <Tag color={v === 'active' ? 'success' : 'default'}>{v === 'active' ? 'Hoạt động' : 'Không hoạt động'}</Tag> }, { title: 'Ngày tạo', dataIndex: 'created_at', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' }, { title: '', width: 50, render: (_, record) => <Dropdown menu={{ items: actions(record) }} trigger={['click']}><Button type="text" icon={<MoreOutlined />} /></Dropdown> }];
  return <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300"><div><h1 className="text-2xl font-semibold">Loại tài liệu</h1><p className="text-muted-foreground mt-1">Quản lý danh mục các loại tài liệu.</p></div><SearchFilterCard><div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 mt-2"><div><label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">Tìm kiếm</label><Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} prefix={<SearchOutlined />} placeholder="Tên hoặc mã loại tài liệu" /></div><div><label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">Trạng thái</label><Select className="w-full" value={status} onChange={v => { setStatus(v); setPage(1); }} options={[{ value: '', label: 'Tất cả' }, { value: 'active', label: 'Hoạt động' }, { value: 'inactive', label: 'Không hoạt động' }]} /></div></div><div className="flex justify-end gap-2"><Button icon={<UndoOutlined />} onClick={() => { setSearch(''); setStatus(''); setPage(1); }}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModal(true); }}>Thêm loại tài liệu</Button></div></SearchFilterCard><div className="w-full p-4 bg-card rounded shadow-sm border border-border"><Table columns={columns} dataSource={filtered} rowKey="id" loading={query.isLoading} bordered pagination={{ current: page, pageSize: limit, total: filtered.length, onChange: (p, s) => { setPage(p); setLimit(s); }, showSizeChanger: true, pageSizeOptions: ['10', '20', '50'] }} /></div><DocumentTypeModal open={modal} data={editing} token={token!} onClose={() => setModal(false)} onSaved={() => { setModal(false); queryClient.invalidateQueries({ queryKey: ['documentTypes'] }); }} /></div>;
}

function DocumentTypeModal({ open, data, token, onClose, onSaved }: { open: boolean; data: DocumentType | null; token: string; onClose: () => void; onSaved: () => void }) {
  const [form] = Form.useForm(); const { message } = App.useApp();
  useEffect(() => { if (open) form.setFieldsValue(data || { status: 'active' }); }, [open, data, form]);
  const mutation = useMutation({ mutationFn: (values: any) => data ? apiService.updateDocumentType(token, data.id, values) : apiService.createDocumentType(token, values), onSuccess: () => { message.success(data ? 'Cập nhật thành công' : 'Tạo mới thành công'); onSaved(); }, onError: (e: any) => message.error(e.message) });
  return <Modal open={open} centered title={data ? 'Chỉnh sửa loại tài liệu' : 'Thêm loại tài liệu'} onCancel={onClose} onOk={() => form.validateFields().then(v => mutation.mutate(v))} okText={data ? 'Cập nhật' : 'Tạo mới'} cancelText="Hủy" confirmLoading={mutation.isPending}><Form form={form} layout="vertical" className="mt-4"><Form.Item name="code" label="Mã loại tài liệu" rules={[{ required: true, message: 'Vui lòng nhập mã' }]}><Input disabled={!!data} className="font-mono uppercase" /></Form.Item><Form.Item name="name" label="Tên loại tài liệu" rules={[{ required: true, message: 'Vui lòng nhập tên' }]}><Input /></Form.Item><Form.Item name="status" label="Trạng thái"><Select options={[{ value: 'active', label: 'Hoạt động' }, { value: 'inactive', label: 'Không hoạt động' }]} /></Form.Item><Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} /></Form.Item></Form></Modal>;
}
