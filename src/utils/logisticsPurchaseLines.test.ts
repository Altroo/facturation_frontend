import {
	purchaseLineFromArticle,
	withPurchaseLines,
	purchaseLinesInCurrency,
	purchaseLineCents,
	purchaseLinesTotal,
} from './logisticsPurchaseLines';
import type { PurchaseFormValues } from '@/types/supplierPurchaseTypes';
const article = {
	id: 1,
	reference: 'ARTICLE',
	designation: 'Article',
	prix_achat: 20,
	devise_prix_achat: 'EUR' as const,
	emplacement: 1,
	emplacement_name: 'Italie',
	marque_name: 'Marque A',
};
const line = purchaseLineFromArticle(article, 'EUR');
it('matches supplier amounts and rounds each line once in cents', () => {
	expect(purchaseLineCents(284, '14.2760')).toBe(405438);
	expect(purchaseLineCents(264, '51.5880')).toBe(1361923);
	expect(purchaseLineCents('0.125', '10.20')).toBe(128);
	expect(purchaseLineCents(49, '9.2039')).toBe(45099);
	expect(purchaseLineCents(49, '')).toBe(0);
	expect(
		purchaseLinesTotal([
			{ quantity: '1', prix_achat: '1.0050' },
			{ quantity: '1', prix_achat: '1.0050' },
		]),
	).toBe(2.02);
});
const values = { lignes: [], origine_marchandise: '', nature_marchandise: '' } as unknown as PurchaseFormValues;
it('prefills the unit price only in the matching currency', () => {
	expect(line.prix_achat).toBe('20');
	expect(purchaseLineFromArticle(article, 'MAD').prix_achat).toBe('');
});
it('derives defaults on addition and removes obsolete defaults when a line is removed', () => {
	const first = withPurchaseLines(values, [line]);
	const second = purchaseLineFromArticle(
		{ ...article, id: 2, emplacement_name: 'Espagne', marque_name: 'Marque B' },
		'EUR',
	);
	const both = withPurchaseLines(first, [line, second]);
	expect(both.origine_marchandise).toBe('Italie, Espagne');
	expect(both.nature_marchandise).toBe('Marque A, Marque B');
	expect(withPurchaseLines(both, [second])).toEqual(
		expect.objectContaining({ origine_marchandise: 'Espagne', nature_marchandise: 'Marque B' }),
	);
});
it('retains manually edited origin and nature when selections change', () => {
	const manual = {
		...withPurchaseLines(values, [line]),
		origine_marchandise: 'Origine vérifiée',
		nature_marchandise: 'Nature vérifiée',
	};
	expect(withPurchaseLines(manual, [])).toEqual(
		expect.objectContaining({ origine_marchandise: 'Origine vérifiée', nature_marchandise: 'Nature vérifiée' }),
	);
});
it('keeps selected metadata when search results move to another page', () => {
	expect(withPurchaseLines({ ...values, lignes: [line] }, [line], []).origine_marchandise).toBe('Italie');
});

it('does not carry a price into a different currency and restores the matching catalog price', () => {
	const selected = { ...values, lignes: [line] };
	const mad = purchaseLinesInCurrency(selected, 'MAD', [article]);
	expect(mad.lignes[0].prix_achat).toBe('');
	expect(purchaseLinesInCurrency(mad, 'EUR', [article]).lignes[0].prix_achat).toBe('20');
});

it('records only removed saved line IDs when replacing and removing articles', () => {
	const original = {
		...values,
		lignes: [
			{ ...line, id: 41 },
			{ ...line, id: 42 },
		],
	};
	const replaced = withPurchaseLines(original, [line, original.lignes[1]]);
	expect(replaced.lignes_retirees).toEqual([41]);
	const removed = withPurchaseLines(replaced, [line]);
	expect(removed.lignes_retirees).toEqual([41, 42]);
	expect(withPurchaseLines(removed, []).lignes_retirees).toEqual([41, 42]);
});
