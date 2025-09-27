'use client';

import React from 'react';
import { ChevronRight, Home, Folder, File } from 'lucide-react';
import { BreadcrumbItem } from '@/types';
import styles from './Breadcrumbs.module.scss';

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  onNavigate: (path: string) => void;
}

export default function Breadcrumbs({ items, onNavigate }: BreadcrumbsProps) {
  if (items.length === 0) return null;

  const getIcon = (type: BreadcrumbItem['type']) => {
    switch (type) {
      case 'repository':
        return <Home size={16} />;
      case 'directory':
        return <Folder size={16} />;
      case 'file':
        return <File size={16} />;
      default:
        return <Folder size={16} />;
    }
  };

  return (
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <ol className={styles.list}>
        {items.map((item, index) => (
          <li key={item.path} className={styles.item}>
            {index > 0 && (
              <ChevronRight size={16} className={styles.separator} />
            )}
            <button
              onClick={() => onNavigate(item.path)}
              className={`${styles.link} ${
                index === items.length - 1 ? styles.current : ''
              }`}
              disabled={index === items.length - 1}
            >
              {getIcon(item.type)}
              <span>{item.name}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
