"use client";

import { AppstoreOutlined, BarsOutlined } from '@ant-design/icons';
import { Segmented } from 'antd';
import { useEffect, useRef, useState } from 'react';

export type ListView = 'table' | 'card';

export function useListView() {
    const [view, setView] = useState<ListView>('table');
    const manuallySelected = useRef(false);

    useEffect(() => {
        if (!manuallySelected.current) {
            setView(window.matchMedia('(max-width: 767px)').matches ? 'card' : 'table');
        }
    }, []);

    const selectView = (value: ListView) => {
        manuallySelected.current = true;
        setView(value);
    };

    return [view, selectView] as const;
}

export default function ListViewSwitch({ value, onChange }: {
    value: ListView;
    onChange: (value: ListView) => void;
}) {
    return <Segmented
        aria-label="Chế độ hiển thị danh sách"
        value={value}
        onChange={onChange}
        options={[
            { value: 'table', label: '', icon: <BarsOutlined /> },
            { value: 'card', label: '', icon: <AppstoreOutlined /> },
        ]}
    />;
}
