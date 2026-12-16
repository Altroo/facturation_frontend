import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { useFormik } from 'formik';
import { useLanguage } from '@/utils/hooks';
import type { PurchaseFormValues, PurchaseLineValues } from '@/types/supplierPurchaseTypes';
import { purchaseLineFromArticle } from '@/utils/logisticsPurchaseLines';
import SupplierPurchaseArticlesGrid from './supplier-purchase-articles-grid';

const article = {
	id: 6,
	reference: '15212 2000',
	designation: 'Kit de montage',
	marque_name: 'Delta Light',
	categorie_name: 'Éclairage',
	unite_name: 'Pièce',
	prix_achat: 14.28,
	devise_prix_achat: 'EUR' as const,
};
const product = purchaseLineFromArticle(article, 'EUR');
const lines = Array.from({ length: 857 }, (_, i) => ({ ...product, id: i + 100, quantity: String(i + 1) }));

function Form({ initial = [] }: { initial?: PurchaseLineValues[] }) {
	const { t } = useLanguage();
	const formik = useFormik<PurchaseFormValues>({
		initialValues: {
			lignes: initial,
			devise_proforma_fournisseur: 'EUR',
			origine_marchandise: '',
			nature_marchandise: '',
		} as PurchaseFormValues,
		onSubmit: jest.fn(),
	});
	return (
		<>
			<SupplierPurchaseArticlesGrid
				lines={formik.values.lignes}
				currency="EUR"
				editor={{
					formik,
					articles: [article, { ...tile, id: 15, reference: 'QA002', designation: 'Dalle' }],
					t,
					disabled: false,
					loadingArticles: false,
					setSearch: jest.fn(),
					addNewArticle: jest.fn(),
					errorFor: () => undefined,
				}}
			/>
			<output data-testid="saved">{JSON.stringify(formik.values)}</output>
		</>
	);
}
const values = (): PurchaseFormValues => JSON.parse(screen.getByTestId('saved').textContent!);
const add = () => fireEvent.click(screen.getByRole('button', { name: /Ajouter article/i }));

it('paginates the read-only dossier without creating any form controls per line', async () => {
	render(<SupplierPurchaseArticlesGrid lines={lines} currency="EUR" />);
	expect(await screen.findByText(/sur 857/)).toBeInTheDocument();
	expect(screen.getAllByText('15212 2000').length).toBeLessThanOrEqual(10);
	expect(screen.queryByRole('button', { name: /Ajouter article|Retirer l’article/i })).not.toBeInTheDocument();
	expect(screen.queryByRole('textbox', { name: /Quantité achetée/ })).not.toBeInTheDocument();
	expect(screen.getByText(/1 Pièce/)).toBeVisible();
	expect(screen.getByText(/142,80 EUR/)).toBeVisible();
});

it('adds an inline selector, auto-fills the catalog price and supports editable numeric cells and delete', async () => {
	render(<Form />);
	add();
	expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	const selector = screen.getByRole('combobox', { name: /Article : référence/ });
	fireEvent.mouseDown(selector);
	fireEvent.click(await screen.findByRole('option', { name: /Kit de montage/ }));
	const price = screen.getByRole('textbox', { name: /Prix unitaire d’achat/ });
	expect(price).toHaveValue('14,28');
	expect(screen.getByText('Éclairage')).toBeInTheDocument();
	expect(screen.getByText('Pièce')).toBeInTheDocument();
	expect(screen.getByText('EUR')).toBeInTheDocument();
	fireEvent.change(price, { target: { value: '19,95' } });
	fireEvent.click(screen.getByRole('button', { name: 'Augmenter' }));
	expect(values().lignes[0]).toMatchObject({ article: 6, quantity: '2', prix_achat: '19.95' });
	expect(await screen.findByText('39,90 EUR')).toBeInTheDocument();
	fireEvent.click(screen.getByRole('button', { name: 'Diminuer' }));
	expect(values().lignes[0].quantity).toBe('1');
	expect(screen.getAllByRole('columnheader').at(-1)).toHaveTextContent('Actions');
	fireEvent.click(screen.getByRole('button', { name: 'Retirer l’article 1' }));
	await waitFor(() => expect(values().lignes).toHaveLength(0));
});

it('keeps four decimal supplier prices visible in the editor and in read-only mode', async () => {
	const corrected = { ...product, quantity: '49', prix_achat: '9.2039' };
	const { unmount } = render(<Form initial={[corrected]} />);
	const price = await screen.findByRole('textbox', { name: /Prix unitaire/ });
	expect(price).toHaveValue('9,2039');
	fireEvent.focus(price);
	fireEvent.change(price, { target: { value: '9,2037' } });
	fireEvent.blur(price);
	expect(price).toHaveValue('9,2037');
	expect(await screen.findByText('450,98 EUR')).toBeVisible();
	unmount();
	render(<SupplierPurchaseArticlesGrid lines={[corrected]} currency="EUR" />);
	expect(await screen.findByText('9,2039 EUR')).toBeVisible();
	expect(screen.getByText('450,99 EUR')).toBeVisible();
});

it('keeps repeated references distinct on later pages and only removes the selected saved ID', async () => {
	render(<Form initial={lines.slice(0, 11)} />);
	add();
	const button = await screen.findByRole('button', { name: 'Retirer l’article 11' });
	const row = within(button.closest('[role="row"]')! as HTMLElement);
	fireEvent.click(row.getByRole('button', { name: 'Augmenter' }));
	expect(values().lignes[10]).toMatchObject({ id: 110, quantity: '12' });
	expect(values().lignes[0].quantity).toBe('1');
	fireEvent.click(button);
	await waitFor(() => expect(values().lignes_retirees).toEqual([110]));
	expect(values().lignes).toHaveLength(11);
	expect(values().lignes.at(-1)?.article).toBeNull();
});

const carton = { nom: 'Carton', quantite: '5.120' };
const palette = { nom: 'Palette', quantite: '51.200' };
const tile = { ...article, unite_name: 'm²', prix_achat: 15, conditionnements: [carton, palette] };
const tileLine = purchaseLineFromArticle(tile, 'EUR', '235.52');
const step = (name: string) => screen.getByRole('button', { name });

it('steps by the selected packaging without rescaling a manually entered quantity or changing the price', async () => {
	expect(purchaseLineFromArticle(tile, 'EUR').quantity).toBe('5.120');
	render(<Form initial={[tileLine]} />);
	const up = await screen.findByRole('button', { name: 'Augmenter' });
	expect(up).toHaveAttribute('title', 'Ajouter 5,12 m²');
	fireEvent.click(up);
	expect(values().lignes[0].quantity).toBe('240.64');
	expect(await screen.findByText(/3\s?609,60 EUR/)).toBeVisible();
	fireEvent.click(step('Diminuer'));
	expect(values().lignes[0].quantity).toBe('235.52');
	fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Conditionnement ligne 1' }));
	fireEvent.click(await screen.findByRole('option', { name: /Palette/ }));
	await waitFor(() =>
		expect(values().lignes[0]).toMatchObject({ quantity: '235.52', prix_achat: '15', conditionnement: palette }),
	);
	fireEvent.click(step('Augmenter'));
	expect(values().lignes[0].quantity).toBe('286.72');
	fireEvent.change(screen.getByRole('textbox', { name: /Quantité achetée/ }), { target: { value: '12,345' } });
	expect(step('Diminuer')).toBeDisabled();
	fireEvent.click(step('Augmenter'));
	expect(values().lignes[0].quantity).toBe('63.545');
});

it('keeps a historical size after a catalog change and prevents exceeding the quantity limit', async () => {
	render(<Form initial={[{ ...tileLine, conditionnements: [palette], quantity: '9999999.999' }]} />);
	expect(await screen.findByRole('button', { name: 'Augmenter' })).toBeDisabled();
	fireEvent.click(step('Diminuer'));
	expect(values().lignes[0].quantity).toBe('9999994.879');
});

it('keeps legacy history unchanged but picks up a new default on the first step', async () => {
	const legacy = { ...tileLine, conditionnement: undefined };
	const { unmount } = render(<SupplierPurchaseArticlesGrid lines={[legacy]} currency="EUR" />);
	expect(await screen.findByText('15212 2000')).toBeVisible();
	expect(screen.queryByText('Conditionnement')).not.toBeInTheDocument();
	unmount();
	render(<Form initial={[legacy]} />);
	fireEvent.click(await screen.findByRole('button', { name: 'Augmenter' }));
	expect(values().lignes[0]).toMatchObject({ quantity: '240.64', conditionnement: carton });
});

it('changes only automatically seeded quantities when replacing or clearing a selection', async () => {
	render(<Form />);
	add();
	const select = async (label: RegExp) => {
		fireEvent.mouseDown(screen.getByRole('combobox', { name: /Article : référence/ }));
		fireEvent.click(await screen.findByRole('option', { name: label }));
	};
	await select(/Dalle/);
	expect(values().lignes[0].quantity).toBe('5.120');
	await select(/Kit de montage/);
	expect(values().lignes[0].quantity).toBe('1');
	await select(/Dalle/);
	fireEvent.click(screen.getByTitle(/Clear|Effacer/));
	expect(values().lignes[0].quantity).toBe('1');
	await select(/Dalle/);
	fireEvent.change(screen.getByRole('textbox', { name: /Quantité achetée/ }), { target: { value: '3' } });
	await select(/Kit de montage/);
	expect(values().lignes[0].quantity).toBe('3');
});
