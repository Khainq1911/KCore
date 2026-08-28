"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CategoryIndexPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/category/personal');
    }, [router]);

    return null;
}
