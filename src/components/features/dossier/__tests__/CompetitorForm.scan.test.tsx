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

    it('says plainly when rate limited, with a next step', async () => {
        await scan({ error: 'Too many requests' }, 429);
        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent(/too many scans/i);
        expect(alert).toHaveTextContent(/wait a minute|enter details manually/i);
    });

    it('says the site could not be reached, with a next step, on network failure', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
        render(<CompetitorForm onSave={vi.fn()} onCancel={vi.fn()} />);
        await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'example.com');
        await userEvent.click(screen.getByRole('button', { name: /^scan$/i }));
        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent(/could not reach/i);
        expect(alert).toHaveTextContent(/enter details manually/i);
    });

    it('shows a scanning state while the request is in flight', async () => {
        vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
        render(<CompetitorForm onSave={vi.fn()} onCancel={vi.fn()} />);
        await userEvent.type(screen.getByPlaceholderText('https://example.com'), 'example.com');
        await userEvent.click(screen.getByRole('button', { name: /^scan$/i }));
        expect(await screen.findByRole('button', { name: /scanning/i })).toBeDisabled();
    });
});
