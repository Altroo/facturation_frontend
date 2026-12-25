import type { ArticleClass } from '@/models/classes';
import type { PurchaseFormValues, PurchaseLineValues } from '@/types/supplierPurchaseTypes';

// Quantity has three decimals and the supplier unit price has four. Round each
// line to cents before summing, matching the server's decimal ROUND_HALF_UP.
export function purchaseLineCents(quantity: string | number, price: string | number): number {
	const q = Number(quantity);
	const p = Number(price);
	if (!(q > 0 && q <= 9999999.999 && p >= 0 && p <= 99999999.9999)) return 0;
	const units = BigInt(Math.round(q * 1000));
	const rate = BigInt(Math.round(p * 10000));
	return Number((units * rate + 50000n) / 100000n);
}

export const purchaseLinesTotal = (lines: Pick<PurchaseLineValues, 'quantity' | 'prix_achat'>[]) =>
	lines.reduce((sum, line) => sum + purchaseLineCents(line.quantity, line.prix_achat), 0) / 100;

export const purchasePriceDecimals = (price: number | null) =>
	price != null && Math.round(price * 10000) % 100 !== 0 ? 4 : 2;

export const purchaseLineFromArticle = (
	article: Partial<ArticleClass> | undefined,
	currency: string,
	quantity?: string,
): PurchaseLineValues => ({
	article: article?.id ?? null,
	photo: typeof article?.photo === 'string' ? article.photo : null,
	categorie_name: article?.categorie_name,
	unite_name: article?.unite_name,
	article_reference: article?.reference ?? '',
	designation: article?.designation ?? '',
	conditionnements: article?.conditionnements,
	conditionnement: article?.conditionnements?.[0],
	quantityIsDefault: quantity === undefined,
	quantity: quantity ?? article?.conditionnements?.[0]?.quantite ?? '1',
	prix_achat: article?.devise_prix_achat === currency ? String(article.prix_achat ?? '') : '',
	expected_emplacement: article?.emplacement ?? null,
	origin_name: article?.emplacement_name ?? '',
	brand_name: article?.marque_name ?? '',
});

export function withPurchaseLines(
	values: PurchaseFormValues,
	lines: PurchaseLineValues[],
	articles: Partial<ArticleClass>[] = [],
	{ preserveMerchandise = false } = {},
): PurchaseFormValues {
	const names = (items: PurchaseLineValues[], key: 'origin_name' | 'brand_name') =>
		[
			...new Set(
				items
					.map(
						(line) =>
							line[key] ||
							articles.find((article) => article.id === line.article)?.[
								key === 'origin_name' ? 'emplacement_name' : 'marque_name'
							],
					)
					.filter(Boolean),
			),
		].join(', ');
	const retained = new Set(lines.map((line) => line.id));
	const removed = values.lignes.flatMap((line) => (line.id && !retained.has(line.id) ? [line.id] : []));
	const updated = {
		...values,
		lignes_retirees: [...(values.lignes_retirees ?? []), ...removed],
		lignes: lines,
	};
	if (preserveMerchandise) return updated;
	return {
		...updated,
		origine_marchandise:
			!values.origine_marchandise || values.origine_marchandise === names(values.lignes, 'origin_name')
				? names(lines, 'origin_name')
				: values.origine_marchandise,
		nature_marchandise:
			!values.nature_marchandise || values.nature_marchandise === names(values.lignes, 'brand_name')
				? names(lines, 'brand_name')
				: values.nature_marchandise,
	};
}

export function purchaseLinesInCurrency(
	values: PurchaseFormValues,
	currency: string,
	articles: Partial<ArticleClass>[],
): PurchaseFormValues {
	return {
		...values,
		devise_proforma_fournisseur: currency,
		lignes: values.lignes.map((line) => {
			const article = articles.find((item) => item.id === line.article);
			return { ...line, prix_achat: article?.devise_prix_achat === currency ? String(article.prix_achat ?? '') : '' };
		}),
	};
}
