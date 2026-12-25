'use client';

import LogistiqueParameterSelect from './logistique-parameter-select';

import SupplierPurchaseArticlesGrid from './supplier-purchase-articles-grid';
import type { SupplierPurchaseProformaFieldsProps } from '@/types/supplierPurchaseTypes';
import { PURCHASE_CONDITIONS } from '@/utils/rawData';
import { CalendarToday, CheckCircle, Description, Notes, Payment, Public, Scale } from '@mui/icons-material';
import { Alert, Stack, Typography } from '@mui/material';
import FormCard, { full } from './supplier-purchase-form-card';

export default function SupplierPurchaseProformaFields({
	companyId,
	isCorrection,
	order,
	text,
	date,
	number,
	select,
	formik,
	articles,
	t,
	setSearch,
	errorFor,
	disabled,
	addNewArticle,
	loadingArticles,
	articlesTotal,
	autocomplete,
	checkbox,
	hasAnomaly,
}: SupplierPurchaseProformaFieldsProps) {
	const linesLocked = !!order?.is_proforma_step_complete && !isCorrection;
	return (
		<>
			<FormCard key="proforma" title="Proforma fournisseur" icon={<Description color="primary" />}>
				{text('numero_proforma_fournisseur', 'N° de proforma fournisseur', <Description fontSize="small" />, true)}
				{date('date_proforma_fournisseur', 'Date de la proforma fournisseur', true)}
				{number('montant_proforma_fournisseur', 'Montant total fournisseur', <Payment fontSize="small" />, 2, true)}
				{select(
					'devise_proforma_fournisseur',
					'Devise de la proforma fournisseur',
					['MAD', 'EUR', 'USD'],
					<Public fontSize="small" />,
					true,
				)}
				<LogistiqueParameterSelect
					kind="incoterm"
					companyId={companyId}
					value={formik.values.incoterm}
					recordId={formik.values.incoterm === order?.incoterm ? order?.incoterm_record : undefined}
					onChange={(term) => void formik.setFieldValue('incoterm', term)}
					onBlur={() => void formik.setFieldTouched('incoterm', true)}
					error={errorFor('incoterm')}
					disabled={disabled}
				/>
				{number('delai_proforma_jours', 'Délai fournisseur (jours)', <CalendarToday fontSize="small" />, 0, true)}
				{order?.is_proforma_step_complete &&
					order.workflow?.proforma_total_editable &&
					Number(formik.values.montant_proforma_fournisseur) !== Number(order.montant_proforma_fournisseur) &&
					full(<Alert severity="info">Les échéances seront recalculées après approbation de la correction.</Alert>)}
			</FormCard>
			<SupplierPurchaseArticlesGrid
				lines={formik.values.lignes}
				currency={formik.values.devise_proforma_fournisseur}
				editor={
					linesLocked
						? undefined
						: { formik, articles, addNewArticle, disabled, errorFor, loadingArticles, setSearch, t, isCorrection }
				}
			>
				<Stack spacing={2} sx={{ mt: 2 }}>
					{isCorrection && order?.is_proforma_step_complete && (
						<Typography variant="body2" color="text.secondary">
							La modification des lignes conserve les paiements et les mouvements de stock déjà enregistrés.
						</Typography>
					)}
					{full(
						<Typography variant="subtitle2">
							Total des articles :{' '}
							{articlesTotal.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
							{formik.values.devise_proforma_fournisseur}
						</Typography>,
					)}
					{formik.values.lignes.length > 0 &&
						formik.values.lignes.every((line) => line.quantity && line.prix_achat) &&
						Number(formik.values.montant_proforma_fournisseur) > 0 &&
						Math.round(articlesTotal * 100) !== Math.round(Number(formik.values.montant_proforma_fournisseur) * 100) &&
						full(
							<Alert severity="warning">
								Le total des articles diffère du montant de la proforma fournisseur. Vérifiez les quantités, les prix,
								les remises et les frais du document avant de valider.
							</Alert>,
						)}
				</Stack>
			</SupplierPurchaseArticlesGrid>
			<FormCard key="controle" title="Conditions d’achat et contrôle" icon={<CheckCircle color="primary" />}>
				{full(
					autocomplete(
						'condition_achat',
						'Conditions d’achat',
						PURCHASE_CONDITIONS.map(([choice, label]) => ({ value: choice, code: label })),
						true,
						<Payment fontSize="small" />,
					),
				)}
				{order?.is_proforma_step_complete &&
					!order.workflow?.proforma_condition_editable &&
					full(
						<Alert severity="info">
							Les conditions d’achat sont verrouillées pour cet échéancier déjà renseigné ou engagé.
						</Alert>,
					)}
				{order?.workflow?.proforma_condition_editable &&
					formik.values.condition_achat !== order.condition_achat &&
					full(
						<Alert severity="info">
							Les nouvelles conditions d’achat et leur échéancier seront appliqués après approbation.
						</Alert>,
					)}
				{formik.values.condition_achat === 'advance100' &&
					full(
						<Alert severity={Number(formik.values.montant_proforma_fournisseur) >= 18000 ? 'error' : 'info'}>
							Le paiement intégral d’avance est réservé aux montants inférieurs à 18 000{' '}
							{formik.values.devise_proforma_fournisseur}, sans conversion.
						</Alert>,
					)}
				<LogistiqueParameterSelect
					kind="origine_marchandise"
					companyId={companyId}
					value={formik.values.origine_marchandise}
					recordId={
						formik.values.origine_marchandise === order?.origine_marchandise
							? order?.origine_marchandise_record
							: undefined
					}
					onChange={(term) => void formik.setFieldValue('origine_marchandise', term)}
					onBlur={() => void formik.setFieldTouched('origine_marchandise', true)}
					error={errorFor('origine_marchandise')}
					disabled={disabled}
				/>
				<LogistiqueParameterSelect
					kind="nature_marchandise"
					companyId={companyId}
					value={formik.values.nature_marchandise}
					recordId={
						formik.values.nature_marchandise === order?.nature_marchandise
							? order?.nature_marchandise_record
							: undefined
					}
					onChange={(term) => void formik.setFieldValue('nature_marchandise', term)}
					onBlur={() => void formik.setFieldTouched('nature_marchandise', true)}
					error={errorFor('nature_marchandise')}
					disabled={disabled}
				/>
				{number('poids_net', 'Poids net (kg)', <Scale fontSize="small" />)}
				{number('poids_brut', 'Poids brut (kg)', <Scale fontSize="small" />)}
				{full(
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
						{checkbox('ecart_prix_proforma', 'Anomalie de prix')}
						{checkbox('ecart_quantite_proforma', 'Anomalie de quantité')}
						{checkbox('ecart_autre_proforma', 'Autre anomalie')}
					</Stack>,
				)}
				{full(
					text(
						'notes_ecarts_proforma',
						'Détail des anomalies / motif',
						<Notes fontSize="small" />,
						false,
						true,
						undefined,
						!hasAnomaly,
					),
				)}
			</FormCard>
		</>
	);
}
