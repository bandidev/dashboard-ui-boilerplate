import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from '../data-table';

const columns = [
  { accessorKey: 'code', header: 'Kode' },
  { accessorKey: 'title', header: 'Judul' },
];

const sampleRows = [
  { id: 1, code: 'KEU/01', title: 'SPJ Operasional' },
  { id: 2, code: 'PEG/02', title: 'SK Kenaikan Pangkat' },
];

describe('Enterprise DataTable', () => {
  it('filters rows in client mode', () => {
    render(<DataTable columns={columns} data={sampleRows} />);
    expect(screen.getByText('SPJ Operasional')).toBeInTheDocument();
    expect(screen.getByText('SK Kenaikan Pangkat')).toBeInTheDocument();

    const input = screen.getByPlaceholderText('Search...');
    fireEvent.change(input, { target: { value: 'Kenaikan' } });

    expect(screen.queryByText('SPJ Operasional')).not.toBeInTheDocument();
    expect(screen.getByText('SK Kenaikan Pangkat')).toBeInTheDocument();
  });

  it('renders empty state and error retry state in server mode', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <DataTable
        mode="server"
        columns={columns}
        data={[]}
        totalCount={0}
        emptyTitle="Kosong"
      />,
    );

    expect(screen.getByText('Kosong')).toBeInTheDocument();

    rerender(
      <DataTable
        mode="server"
        columns={columns}
        data={[]}
        totalCount={0}
        error={new Error('Server timeout')}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText('Server timeout')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Coba Lagi'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
