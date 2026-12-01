import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompetitorForm } from '../CompetitorForm';

const page = (over: Record<string, unknown> = {}) => ({
    title: '', pricing: '', h1: '', features: [], h2s: [], techStack: [], ctaButtons: [], socialLinks: {}, openGraph: {},
    ...over,
});

const scan = async (body: unknown, status = 200) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));
    render(<CompetitorForm onSave={vi.fn()} onCancel={vi.fn()} />);
    await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'example.com');
    await userEvent.click(screen.getByRole('button', { name: /^scan$/i }));
};

describe('CompetitorForm scan outcome', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('says nothing was found, and why, when the page has no usable content', async () => {
        await scan(page());
        expect(await screen.findByRole('status')).toHaveTextContent(/found nothing/i);
        expect(screen.getByRole('status')).toHaveTextContent(/title|JavaScript|block/i);
        expect(screen.queryByText(/extracted successfully/i)).not.toBeInTheDocument();
    });

    it('reports how many items were found', async () => {
        await scan(page({ title: 'Example Domain', description: 'Hi', features: ['a', 'b'], techStack: ['React'] }));
        expect(await screen.findByRole('status')).toHaveTextContent(/found 5 items/i);
    });

    it('reports a failure with its reason', async () => {
        await scan({ error: 'Target returned an error' }, 502);
        expect(await screen.findByRole('alert')).toHaveTextContent(/scan failed.*target returned an error/i);
    });
});
