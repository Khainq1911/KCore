import React, { useRef, useState } from 'react';
import { UploadOutlined } from '@ant-design/icons';
import { Alert, Button, Modal, App } from 'antd';
import { apiService } from '@/lib/api';

type Props = { open: boolean; token: string; onClose: () => void; onSuccess: () => void };

export default function ImportJobsModal({ open, token, onClose, onSuccess }: Props) {
    const { message } = App.useApp();
    const inputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<{ line?: string; description: string } | null>(null);

    const close = () => {
        if (loading) return;
        setFile(null);
        setError(null);
        onClose();
    };

    const selectFile = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0];
        event.target.value = '';
        if (!selected) return;
        setFile(selected);
        setError(null);
    };

    const importFile = async () => {
        if (!file) return;
        setLoading(true);
        setError(null);
        try {
            const result = await apiService.importJobs(token, file);
            message.success(result.message || 'Import công việc thành công');
            onSuccess();
            setFile(null);
            setError(null);
            onClose();
        } catch (err) {
            const messageText = err instanceof Error ? err.message : 'Import công việc thất bại';
            const match = messageText.match(/dòng\s+(\d+)\s*:\s*(.*)/i);
            setError(match ? { line: match[1], description: match[2] } : { description: messageText });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            title="Import công việc từ Excel"
            open={open}
            onCancel={close}
            onOk={importFile}
            okText="Import"
            cancelText="Hủy"
            confirmLoading={loading}
            okButtonProps={{ disabled: !file }}
            mask={{ closable: !loading }}
        >
            <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Chọn file Excel theo đúng template trước khi import.</p>
                <input ref={inputRef} type="file" accept=".xlsx" onChange={selectFile} className="hidden" />
                <Button onClick={() => inputRef.current?.click()} icon={<UploadOutlined />}>Chọn file Excel</Button>
                {file && <div className="rounded-lg bg-surface-container px-3 py-2 text-sm">{file.name}</div>}
                {error && (
                    <Alert
                        type="error"
                        showIcon
                        title={error.line ? `Lỗi tại dòng ${error.line}` : 'Import thất bại'}
                        description={error.description}
                    />
                )}
            </div>
        </Modal>
    );
}
