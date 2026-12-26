'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Alert,
	Button,
	Box,
	Card,
	CardContent,
	Chip,
	Divider,
	Link,
	Stack,
	Typography,
	useMediaQuery,
	useTheme,
} from '@mui/material';
import {
	AccountBalance,
	ArrowBack,
	Business,
	CalendarToday,
	CheckCircle,
	Close,
	Description,
	Edit,
	Email,
	ExpandMore,
	History,
	Inventory,
	LocalShipping,
	Notes,
	Payment,
	Person,
	Send,
} from '@mui/icons-material';
import PrimaryLoadingButton from '@/components/htmlElements/buttons/primaryLoadingButton/primaryLoadingButton';
import NavigationBar from '@/components/layouts/navigationBar/navigationBar';
import ApiProgress from '@/components/formikElements/apiLoading/apiProgress/apiProgress';
import ActionModals from '@/components/htmlElements/modals/actionModal/actionModals';
import NoPermission from '@/components/shared/noPermission/noPermission';
import { LogistiqueDocumentsViewCard } from './logistique-documents-card';
import CreditOpeningForm from './credit-opening-form';
import SupplierPurchaseArticlesGrid from './supplier-purchase-articles-grid';
import SupplierPurchaseSteps from './supplier-purchase-steps';
import { PurchaseHistory, PurchaseReceipts } from './supplier-purchase-sections';
import { useInitAccessToken } from '@/contexts/InitContext';
import { useAppSelector, useToast } from '@/utils/hooks';
import { getInitStateToken, getUserCompaniesState } from '@/store/selectors';
import { useGetUserCompaniesQuery } from '@/store/services/company';
import {
	useGetLogistiqueQuery,
	usePatchLogistiqueStatutMutation,
	usePurchaseActionMutation,
	useRetryLogistiquePaymentEmailMutation,
	useSetLogistiqueProofEmailStatusMutation,
	useStartLogistiquePaymentMutation,
} from '@/store/services/logistique';
import { useLogistiqueEmailPolling } from './use-logistique-email-polling';
import { extractApiErrorMessage, formatNumberWithSpaces, listReturnUrl } from '@/utils/helpers';
import { logistiqueManagerRoles, PURCHASE_CONDITIONS } from '@/utils/rawData';
import { LOGISTIQUE_ADD, LOGISTIQUE_EDIT, LOGISTIQUE_LIST, LOGISTIQUE_SUPPLIERS } from '@/utils/routes';
import type { LogistiqueFormProps, LogistiquePaymentInstallment } from '@/types/logistiqueTypes';
import type { PurchaseFormMode } from '@/types/supplierPurchaseTypes';
import Styles from '@/styles/dashboard/dashboard.module.sass';
import Controls from '@/styles/dashboard/logistique/logistique-controls.module.sass';

const money = (amount: unknown, currency?: string) =>
	`${Number(amount ?? 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency ?? ''}`;
const date = (entry?: string | null) =>
	entry ? new Date(entry.length === 10 ? `${entry}T00:00:00` : entry).toLocaleDateString('fr-FR') : '-';
const dateTime = (entry?: string | null) =>
	entry ? new Date(entry).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '-';
const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, columnGap: 3, rowGap: 1 };
function DetailCard({
	title,
	icon,
	action,
	children,
}: {
	title: string;
	icon: ReactNode;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<Card elevation={2} sx={{ borderRadius: 2, minWidth: 0, flexShrink: 0 }}>
			<CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
				<Stack
					direction={{ xs: 'column', sm: 'row' }}
					spacing={1.5}
					sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', mb: 2 }}
				>
					<Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
						{icon}
						<Typography variant="h6" sx={{ fontWeight: 700 }}>
							{title}
						</Typography>
					</Stack>
					{action}
				</Stack>
				<Divider sx={{ mb: 2 }} />
				<Stack spacing={2}>{children}</Stack>
			</CardContent>
		</Card>
	);
}
function InfoRow({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
	return (
		<Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', py: 0.75, minWidth: 0 }}>
			<Box
				sx={{
					color: 'primary.main',
					display: 'flex',
					alignItems: 'center',
					flexShrink: 0,
					pt: 0.25,
					'& .MuiSvgIcon-root': { fontSize: 20 },
				}}
			>
				{icon ?? <Description />}
			</Box>
			<Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
				<Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
					{label}
				</Typography>
				<Typography component="div" variant="body1" sx={{ overflowWrap: 'anywhere' }}>
					{value === null || value === undefined || value === '' ? '-' : value}
				</Typography>
			</Stack>
		</Stack>
	);
}

export default function SupplierPurchase({ session, company_id, id }: LogistiqueFormProps) {
	const token = useInitAccessToken(session);
	const router = useRouter();
	const query = useSearchParams();
	const [chosenStep, setChosenStep] = useState<string | null>(null);
	const theme = useTheme();
	const mobile = useMediaQuery(theme.breakpoints.down('sm'));
	const { onSuccess, onError } = useToast();
	const userId = useAppSelector(getInitStateToken).user.pk;
	const companyState = useAppSelector(getUserCompaniesState);
	const { data: companies, isLoading: loadingCompanies } = useGetUserCompaniesQuery(undefined, { skip: !token });
	const company = (companies ?? companyState)?.find((entry) => entry.id === company_id);
	const { data: order, isLoading, error, refetch } = useGetLogistiqueQuery({ id: id ?? 0 }, { skip: !token || !id });
	useLogistiqueEmailPolling(order, !!token, refetch);
	const [purchase] = usePurchaseActionMutation();
	const [startPayment] = useStartLogistiquePaymentMutation();
	const [proofSent] = useSetLogistiqueProofEmailStatusMutation();
	const [retryEmail] = useRetryLogistiquePaymentEmailMutation();
	const [globalStatus] = usePatchLogistiqueStatutMutation();
	const [busy, setBusy] = useState(false);
	const [actionError, setActionError] = useState('');
	const [pending, setPending] = useState<'Annulé' | 'Rouvert' | 'Clôture' | 'Livraison client' | null>(null);
	const canManage = !!company?.role && logistiqueManagerRoles.has(company.role);
	const cancelled = order?.statut_global === 'Annulé';
	const needsAdoption = !!order?.can_adopt_supplier_workflow;
	const purchaseLines = order?.lignes?.filter((line) => !line.proforma && !line.source_line && !line.client);
	const hasUnconfirmedSourceLines = purchaseLines?.length !== order?.lignes?.length;
	const hasProformaDetails =
		!!order &&
		(order.numero_proforma_fournisseur ||
			order.date_proforma_fournisseur ||
			order.proforma_fournisseur_file ||
			Number(order.montant_proforma_fournisseur) ||
			order.proforma_controlee_le ||
			order.is_proforma_step_complete ||
			order.lignes?.length ||
			order.incoterm ||
			order.delai_proforma_jours != null ||
			order.origine_marchandise ||
			order.nature_marchandise ||
			Number(order.poids_net) ||
			Number(order.poids_brut) ||
			order.ecart_prix_proforma ||
			order.ecart_quantite_proforma ||
			order.ecart_autre_proforma ||
			order.notes_ecarts_proforma);

	const active = !!order && !needsAdoption && !cancelled && order.statut !== 'Clôture';
	const currentStep = order?.workflow?.etape_courante ?? 'proforma';
	const requestedStep = chosenStep ?? query.get('etape');
	const selectedStep = order?.workflow?.etapes?.some((step) => step.key === requestedStep && step.accessible)
		? requestedStep!
		: currentStep;
	const previousStep = useRef(currentStep);
	useEffect(() => {
		const before = previousStep.current;
		previousStep.current = currentStep;
		if (before !== currentStep && ['paiement', 'solde'].includes(before) && requestedStep === before) {
			setChosenStep(null);
			const url = new URL(window.location.href);
			url.searchParams.delete('etape');
			router.replace(url.pathname + url.search);
		}
	}, [currentStep, requestedStep, router]);
	const isCurrentStep = selectedStep === currentStep;
	const canEdit = canManage && active && isCurrentStep;
	const responsible = userId != null && order?.responsable === userId;
	const pendingProforma = order?.change_requests?.some(
		(request) =>
			request.etape === 'proforma' &&
			request.statut === 'pending' &&
			request.has_proposal &&
			(request.demandeur === userId || responsible || company?.role === 'Caissier'),
	);
	const creator = order?.created_by_user === userId;
	const accounting = company?.role === 'Comptable' && order?.paiement_assigne_a === userId;
	const edit = (mode: PurchaseFormMode, installment?: number) =>
		router.push(
			`${id ? LOGISTIQUE_EDIT(id, company_id) : LOGISTIQUE_ADD(company_id)}&etape=${mode}${installment ? `&echeance_id=${installment}` : ''}`,
		);
	async function run(work: () => Promise<unknown>, message = 'Modifications enregistrées.') {
		if (busy) return false;
		setBusy(true);
		setActionError('');
		try {
			await work();
			onSuccess(message);
			return true;
		} catch (failure) {
			const text = extractApiErrorMessage(failure, 'Impossible de terminer cette action.');
			setActionError(text);
			onError(text);
			return false;
		} finally {
			setBusy(false);
		}
	}
	const actionButton = (label: string, onClick: () => void, enabled = true, icon: ReactNode = <Edit />) => (
		<PrimaryLoadingButton
			buttonText={label}
			size="small"
			loading={busy}
			active={enabled && !busy}
			inverted
			onClick={onClick}
			type="button"
			startIcon={icon}
		/>
	);
	const orderFiles = order
		? (
				[
					['proforma_fournisseur_file', 'Proforma fournisseur'],
					['titre_importation_file', 'Titre d’importation'],
					['documents_originaux_file', 'Documents originaux'],
					['justificatifs_file', 'Justificatifs'],
					['bon_reception_file', 'Bon de réception'],
				] as const
			).map(([field, label]) => ({ field, label, currentUrl: order[field] }))
		: [];
	function supplierProof(item: LogistiquePaymentInstallment) {
		if (!item.paiement_valide_le || (item.justificatif_facultatif && !item.justificatif_file)) return null;
		if (item.preuve_envoyee_fournisseur_le)
			return (
				<Alert severity="success">
					Justificatif transmis au fournisseur le {dateTime(item.preuve_envoyee_fournisseur_le)}.
				</Alert>
			);
		return creator && canManage && !cancelled && isCurrentStep ? (
			actionButton(
				'Justificatif transmis au fournisseur',
				() => {
					void run(() => proofSent({ id: id!, echeance_id: item.id, email_envoye: true }).unwrap());
				},
				true,
				<Email />,
			)
		) : (
			<Typography variant="body2" color="text.secondary">
				Le créateur du dossier doit transmettre le justificatif au fournisseur.
			</Typography>
		);
	}
	function paymentCard(item: LogistiquePaymentInstallment) {
		const readiness = order?.workflow?.paiements?.find((entry) => entry.id === item.id);
		return (
			<Box key={item.id} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
				<Stack spacing={2}>
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
						<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
							{item.declencheur === 'advance' ? 'Avance' : Number(item.pourcentage) < 100 ? 'Solde' : 'Paiement'}{' '}
							{Number(item.pourcentage)} % : {money(item.montant_prevu, item.devise)}
						</Typography>
						<Chip
							size="small"
							label={
								item.justificatif_facultatif && item.statut_traitement === 'Paiement effectué – Justificatif à joindre'
									? 'Paiement effectué · À valider'
									: item.statut_traitement
							}
							color={item.paiement_valide_le ? 'success' : 'default'}
						/>
					</Stack>
					<Box sx={grid}>
						<InfoRow label="Méthode" value={item.methode_paiement} icon={<Payment />} />
						<InfoRow label="Date d’échéance" value={date(item.date_echeance)} icon={<CalendarToday />} />
					</Box>
					{readiness?.raison_attente && !item.paiement_valide_le && (
						<Alert severity="info">{readiness.raison_attente}</Alert>
					)}
					{!item.demandee_le &&
						!item.paiement_valide_le &&
						responsible &&
						canEdit &&
						actionButton(
							'Transmettre au comptable',
							() => edit('demande_paiement', item.id),
							!!readiness?.demande_possible,
							<Send />,
						)}
					{accounting && active && isCurrentStep && item.demandee_le && !item.paiement_valide_le && (
						<>
							{item.statut_traitement === 'Paiement à traiter' &&
								actionButton(
									'Commencer le paiement',
									() => {
										void run(() => startPayment({ id: id!, echeance_id: item.id }).unwrap());
									},
									!readiness?.raison_attente,
									<Payment />,
								)}
							{item.statut_traitement === 'Paiement en cours' &&
								actionButton('Enregistrer le paiement', () => edit('paiement', item.id), true, <Payment />)}
							{item.statut_traitement === 'Paiement effectué – Justificatif à joindre' &&
								actionButton(
									item.justificatif_facultatif ? 'Valider le paiement' : 'Joindre et valider le justificatif',
									() => edit('justificatif', item.id),
									true,
									<CheckCircle />,
								)}
						</>
					)}
					{item.execution_enregistree_le && (
						<Box sx={grid}>
							<InfoRow label="Montant payé" value={money(item.montant_paye, item.devise)} icon={<Payment />} />
							<InfoRow label="Date du paiement" value={date(item.date_paiement)} icon={<CalendarToday />} />
							<InfoRow label="Référence bancaire" value={item.reference_bancaire} />
							<InfoRow label="Commentaire du paiement" value={item.commentaire} icon={<Notes />} />
						</Box>
					)}
					{item.paiement_valide_le && (
						<>
							<InfoRow
								label="Paiement validé"
								value={`${dateTime(item.paiement_valide_le)} · ${item.paiement_valide_par_name ?? '-'}`}
								icon={<CheckCircle />}
							/>

							{item.notification_createur_erreur ? (
								<Alert severity="warning">
									{item.notification_createur_erreur}
									{canManage && !cancelled && (
										<PrimaryLoadingButton
											buttonText="Relancer la notification"
											size="small"
											loading={false}
											active={!busy}
											inverted
											onClick={() => {
												void run(() =>
													purchase({
														id: id!,
														data: { action: 'relancer_notification', echeance_id: item.id },
													}).unwrap(),
												);
											}}
										/>
									)}
								</Alert>
							) : (
								<Typography variant="body2" color="text.secondary">
									{item.notification_createur_envoyee_le
										? 'Le créateur a été prévenu par e-mail.'
										: 'Notification du créateur en cours.'}
								</Typography>
							)}
							{supplierProof(item)}
						</>
					)}
				</Stack>
			</Box>
		);
	}
	const credit = order?.credit_documentaire;
	const creditBalance = order?.echeancier_paiement?.filter((item) => item.declencheur !== 'advance');
	const creditCard = order?.condition_achat === 'advance30_lc70' &&
		order.is_proforma_step_complete &&
		(credit || (active && creditBalance?.some((item) => !item.paiement_valide_le))) && (
			<DetailCard
				title="Crédit documentaire"
				icon={<AccountBalance color="primary" />}
				action={
					<Chip
						size="small"
						color={credit?.ouvert_le ? 'success' : credit ? 'warning' : 'default'}
						label={
							credit?.transmis_fournisseur_le
								? 'Accusé transmis'
								: credit?.ouvert_le
									? 'Crédit ouvert'
									: credit
										? 'Ouverture demandée'
										: 'À demander'
						}
					/>
				}
			>
				<Box sx={grid}>
					<InfoRow
						label="Montant du crédit (70 %)"
						icon={<Payment />}
						value={money(
							creditBalance?.reduce((sum, item) => sum + Number(item.montant_prevu), 0),
							order.devise_proforma_fournisseur,
						)}
					/>
					{credit && <InfoRow label="Comptable affecté" icon={<Person />} value={credit.comptable_name} />}
					{credit && (
						<InfoRow label="Demande d’ouverture" icon={<CalendarToday />} value={dateTime(credit.demande_le)} />
					)}
					{credit?.ouvert_le && (
						<InfoRow label="Ouverture enregistrée" icon={<CheckCircle />} value={dateTime(credit.ouvert_le)} />
					)}
				</Box>
				{!credit?.ouvert_le && (
					<Typography variant="body2" color="text.secondary">
						L’avance de 30 % peut être traitée sans attendre l’ouverture du crédit documentaire.
					</Typography>
				)}
				{!credit &&
					responsible &&
					canManage &&
					active &&
					actionButton(
						'Demander l’ouverture du crédit documentaire',
						() =>
							void run(
								() => purchase({ id: order.id, data: { action: 'demander_ouverture_credit' } }).unwrap(),
								'Demande d’ouverture transmise au comptable.',
							),
						true,
						<Send />,
					)}
				{credit &&
					!credit.ouvert_le &&
					active &&
					company?.role === 'Comptable' &&
					userId != null &&
					credit.comptable === userId && (
						<CreditOpeningForm
							key={order.id}
							busy={busy}
							onRegister={(data) =>
								run(
									() => purchase({ id: order.id, data }).unwrap(),
									'Ouverture enregistrée. L’accusé est disponible pour la logistique.',
								)
							}
						/>
					)}
				{credit?.accuse_ouverture_file && (
					<Link href={credit.accuse_ouverture_file} target="_blank" rel="noopener noreferrer">
						Télécharger l’accusé d’ouverture
					</Link>
				)}
				{credit?.transmis_fournisseur_le ? (
					<Alert severity="success">
						Accusé transmis au fournisseur le {dateTime(credit.transmis_fournisseur_le)}.
					</Alert>
				) : (
					credit?.accuse_ouverture_file &&
					active &&
					canManage &&
					(responsible || creator) && (
						<>
							<Typography variant="body2">
								Envoyez l’accusé au fournisseur, puis confirmez la transmission ici.
							</Typography>
							{actionButton(
								'Confirmer la transmission au fournisseur',
								() =>
									void run(
										() => purchase({ id: order.id, data: { action: 'confirmer_transmission_credit' } }).unwrap(),
										'Transmission confirmée.',
									),
								true,
								<Email />,
							)}
						</>
					)
				)}
			</DetailCard>
		);
	const bank = order && (
		<DetailCard
			key="bank"
			title={selectedStep === 'titre' ? 'Titre d’importation' : 'Banque et paiement'}
			icon={<Payment color="primary" />}
		>
			<Box sx={grid}>
				<InfoRow
					label="Conditions d’achat"
					value={PURCHASE_CONDITIONS.find(([choice]) => choice === order.condition_achat)?.[1]}
					icon={<Payment />}
				/>
				<InfoRow
					label="Solde restant"
					value={money(order.solde_restant, order.devise_proforma_fournisseur)}
					icon={<Payment />}
				/>
				<InfoRow label="N° de domiciliation" value={order.numero_domiciliation} />
				<InfoRow label="Banque" value={order.banque} icon={<Business />} />
				<InfoRow
					label="Montant du titre d’importation"
					value={money(order.montant_titre_importation, order.devise_titre_importation)}
					icon={<Payment />}
				/>
				<InfoRow
					label="Date du titre d’importation"
					value={date(order.date_titre_importation)}
					icon={<CalendarToday />}
				/>
				<InfoRow
					label="Statut du titre d’importation"
					value={order.date_validation_titre_importation ? 'Validé' : order.statut_titre_importation}
				/>
				<InfoRow label="Date de validité du" value={date(order.date_validite_titre_du)} icon={<CalendarToday />} />
				<InfoRow label="Date de validité au" value={date(order.date_validite_titre_au)} icon={<CalendarToday />} />
				<InfoRow
					label="Comptable affecté"
					value={
						order.paiement_assigne_a_name ||
						(Number(order.solde_restant) === 0 ? 'Aucun paiement à traiter' : 'Affecté lors de la demande de paiement')
					}
					icon={<Person />}
				/>
				<InfoRow label="Suivi bancaire" value={order.statut_banque_paiement} />
				<InfoRow
					label="Traitement comptable"
					value={
						order.statut_traitement_paiement === 'Paiement effectué – Justificatif à joindre' &&
						order.echeancier_paiement?.some(
							(item) => item.justificatif_facultatif && item.statut_traitement === order.statut_traitement_paiement,
						)
							? 'Paiement effectué · À valider'
							: order.statut_traitement_paiement
					}
				/>
				<InfoRow label="État du paiement" value={order.statut_paiement} />
			</Box>
			{canEdit &&
				selectedStep === 'titre' &&
				order.statut_paiement === 'Non demandé' &&
				actionButton(
					order.titre_importation_file ? 'Modifier le titre d’importation' : 'Renseigner le titre d’importation',
					() => edit('titre'),
				)}
			{order.demande_paiement_email_statut === 'Échec' && (
				<Alert severity="warning">
					La transmission au comptable a échoué.
					{responsible && canEdit && (
						<PrimaryLoadingButton
							buttonText="Réessayer l’envoi"
							size="small"
							loading={false}
							active={!busy}
							inverted
							onClick={() => {
								void run(() => retryEmail({ id: id! }).unwrap());
							}}
						/>
					)}
				</Alert>
			)}
			{['En attente', 'Envoi en cours'].includes(order.demande_paiement_email_statut) && (
				<Alert severity="info">Transmission au comptable en cours.</Alert>
			)}
			{selectedStep !== 'titre' &&
				(order.echeancier_paiement?.length ? (
					order.echeancier_paiement
						.filter((item) =>
							order.workflow?.etapes?.find((step) => step.key === selectedStep)?.payment_ids?.includes(item.id),
						)
						.map(paymentCard)
				) : (
					<Typography variant="body2" color="text.secondary">
						Les paiements seront calculés après validation de la proforma fournisseur.
					</Typography>
				))}
		</DetailCard>
	);
	const preparation = order && (
		<DetailCard key="preparation" title="Préparation fournisseur" icon={<LocalShipping color="primary" />}>
			<Box sx={grid}>
				<InfoRow
					label="Date de début de production"
					value={order.date_debut_production ? date(order.date_debut_production) : 'Non renseignée'}
					icon={<CalendarToday />}
				/>
				<InfoRow label="Date d’expédition prévue" value={date(order.date_expedition_prevue)} icon={<CalendarToday />} />
			</Box>
			{order.production_confirmee_le && (
				<Typography variant="body2" color="text.secondary">
					Confirmation enregistrée dans l’application le {dateTime(order.production_confirmee_le)}.
				</Typography>
			)}
			{order.production_confirmee_le &&
				!order.date_debut_production &&
				active &&
				canManage &&
				!isCurrentStep &&
				!order.change_requests?.some(
					(request) =>
						request.etape === 'production' &&
						(request.statut === 'approved' || (request.statut === 'pending' && request.has_proposal)),
				) && (
					<Alert severity="info">
						Pour renseigner la date réelle de début de production, cliquez sur « Proposer une modification ».
					</Alert>
				)}
			{order.echeancier_paiement
				?.filter((item) => item.declencheur === 'advance' && item.paiement_valide_le)
				.map((item) => (
					<Box key={item.id}>
						<Typography variant="subtitle2" sx={{ mb: 1 }}>
							Justificatif de l’avance de {money(item.montant_paye, item.devise)}
						</Typography>
						{supplierProof(item)}
					</Box>
				))}
			{order.workflow?.raison_preparation && <Alert severity="info">{order.workflow.raison_preparation}</Alert>}
			{canEdit &&
				actionButton(
					'Suivre la production',
					() => edit('production'),
					!!order.is_proforma_step_complete,
					<LocalShipping />,
				)}
		</DetailCard>
	);
	const shipping = order && (
		<DetailCard key="shipping" title="Expédition et documents" icon={<LocalShipping color="primary" />}>
			<Box sx={grid}>
				<InfoRow label="Date réelle d’expédition" value={date(order.date_expedition_reelle)} icon={<CalendarToday />} />
				<InfoRow label="Transport" value={order.transport} icon={<LocalShipping />} />
				<InfoRow label="Documents originaux requis" value={order.documents_originaux_requis ? 'Oui' : 'Non'} />
				<InfoRow label="État des documents originaux" value={order.statut_documents_originaux || 'Non renseigné'} />
			</Box>
			{canEdit &&
				actionButton(
					order.date_expedition_reelle ? 'Modifier les documents d’expédition' : 'Enregistrer l’expédition',
					() => edit('expedition'),
					!!order.production_confirmee_le,
					<LocalShipping />,
				)}
		</DetailCard>
	);
	const transit = order && (
		<DetailCard key="transit" title="Transit et douane" icon={<LocalShipping color="primary" />}>
			<Box sx={grid}>
				<InfoRow label="Arrivée au Maroc" value={date(order.date_arrivee_maroc)} icon={<CalendarToday />} />
				<InfoRow
					label="Documents remis à la banque"
					value={date(order.documents_remis_banque_le)}
					icon={<Description />}
				/>
				<InfoRow label="Transport" value={money(order.cout_transport, 'MAD')} />
				<InfoRow label="Frais de transit" value={money(order.frais_transit, 'MAD')} />
				<InfoRow label="Droits de douane" value={money(order.frais_douane, 'MAD')} />
				{order.autres_frais_virement_actif && (
					<InfoRow
						label="Autres frais (virement)"
						value={`${money(order.autres_frais_virement, 'MAD')} · ${order.description_frais_virement || '-'}`}
					/>
				)}
				{order.autres_frais_cash_actif && (
					<InfoRow
						label="Autres frais (cash)"
						value={`${money(order.autres_frais_cash, 'MAD')} · ${order.description_frais_cash || '-'}`}
					/>
				)}
			</Box>
			{canEdit &&
				actionButton(
					'Modifier le transit et les frais',
					() => edit('transit'),
					!!order.date_expedition_reelle,
					<LocalShipping />,
				)}
		</DetailCard>
	);
	const receipt = order && (
		<DetailCard key="receipt" title="Réception et livraison" icon={<Inventory color="primary" />}>
			{hasUnconfirmedSourceLines ? (
				<Alert severity="info">
					Les quantités attendues seront établies après le contrôle de la proforma fournisseur.
				</Alert>
			) : (
				<PurchaseReceipts order={order} stockEnabled={!!company?.stock_management_enabled} />
			)}
			{canEdit &&
				!order.date_reelle &&
				actionButton(
					'Enregistrer une réception',
					() => edit('reception'),
					!!order.date_expedition_reelle,
					<Inventory />,
				)}
			{canEdit &&
				order.date_reelle &&
				order.statut !== 'Livraison client' &&
				actionButton('Confirmer la livraison', () => setPending('Livraison client'), true, <CheckCircle />)}
		</DetailCard>
	);
	return (
		<Stack direction="column" sx={{ position: 'relative' }}>
			<NavigationBar title={order ? `Dossier ${order.numero_commande}` : 'Dossier fournisseur'}>
				<main className={`${Styles.main} ${Styles.fixMobile}`}>
					{isLoading || loadingCompanies || !token ? (
						<ApiProgress backdropColor="#FFFFFF" circularColor="#0D070B" />
					) : error ? (
						<Alert severity="error">
							{extractApiErrorMessage(error, 'Impossible de charger le dossier.')}
							<PrimaryLoadingButton
								buttonText="Réessayer"
								size="small"
								loading={false}
								active
								inverted
								onClick={() => refetch()}
							/>
						</Alert>
					) : !order || !company ? (
						<NoPermission />
					) : (
						<Stack spacing={2} sx={{ p: { xs: 2, md: 3 }, width: '100%', minWidth: 0 }}>
							<Stack
								direction={mobile ? 'column' : 'row'}
								spacing={2}
								sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
							>
								<Button
									variant="outlined"
									size="small"
									startIcon={<ArrowBack />}
									onClick={() => router.push(listReturnUrl(`${LOGISTIQUE_LIST}?company_id=${company_id}`))}
									sx={{ width: mobile ? '100%' : 'auto' }}
								>
									Retour à la liste
								</Button>
								<Stack
									direction="row"
									role="group"
									aria-label="Actions du dossier"
									sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}
								>
									{canManage && needsAdoption && (
										<PrimaryLoadingButton
											buttonText={needsAdoption ? 'Compléter le dossier' : 'Modifier le dossier'}
											size="small"
											loading={false}
											active
											inverted
											startIcon={<Edit />}
											onClick={() => edit('dossier')}
											cssClass={Controls.mobileFullWidth}
										/>
									)}
									{company.can_change_document_status && order.statut !== 'Clôture' && (
										<PrimaryLoadingButton
											buttonText={cancelled ? 'Rouvrir le dossier' : 'Annuler le dossier'}
											size="small"
											loading={false}
											active={!busy}
											inverted
											color={cancelled ? 'primary' : 'error'}
											startIcon={cancelled ? <History /> : <Close />}
											onClick={() => setPending(cancelled ? 'Rouvert' : 'Annulé')}
										/>
									)}
								</Stack>
							</Stack>
							{actionError && (
								<Alert severity="error" onClose={() => setActionError('')}>
									{actionError}
								</Alert>
							)}
							<Alert severity={order.statut_global === 'En retard' ? 'warning' : 'info'}>
								<Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
									Prochaine action
								</Typography>
								{needsAdoption
									? 'Complétez les informations du fournisseur pour poursuivre ce dossier avec le parcours validé. Les documents et l’historique seront conservés.'
									: order.workflow?.prochaine_action}
							</Alert>
							{!needsAdoption && (
								<SupplierPurchaseSteps
									order={order}
									selected={selectedStep}
									userId={userId}
									canManage={canManage && active}
									canReview={company.role === 'Caissier'}
									busy={busy}
									onSelect={setChosenStep}
									onAction={(data) => run(() => purchase({ id: order.id, data }).unwrap())}
									onEdit={(step, approval) =>
										router.push(
											`${LOGISTIQUE_EDIT(order.id, company_id)}&etape=${['paiement', 'solde'].includes(step) ? 'paiement' : step}&${approval ? `correction_id=${approval}` : 'proposer=1'}${['paiement', 'solde'].includes(step) ? `&etape_correction=${step}&echeance_id=${order.workflow?.etapes?.find((entry) => entry.key === step)?.payment_ids?.[0] ?? ''}` : ''}`,
										)
									}
								/>
							)}
							{(selectedStep === 'dossier' || needsAdoption) && (
								<DetailCard title="Informations du dossier" icon={<Business color="primary" />}>
									<Box sx={grid}>
										<InfoRow label="Référence" value={order.numero_commande} />
										<InfoRow label="Fournisseur" value={order.fournisseur} icon={<Business />} />
										<InfoRow label="E-mail du fournisseur" value={order.fournisseur_email} icon={<Email />} />
										<InfoRow label="Responsable" value={order.responsable_name} icon={<Person />} />
										<InfoRow
											label="Date prévue de fin du dossier"
											value={date(order.date_prevue)}
											icon={<CalendarToday />}
										/>
										<InfoRow label="Phase du dossier" value={order.statut} icon={<LocalShipping />} />
										<InfoRow
											label="État du dossier"
											value={
												<Chip
													label={order.statut_global}
													color={
														order.statut_global === 'En retard'
															? 'warning'
															: order.statut === 'Clôture'
																? 'success'
																: 'info'
													}
													size="small"
												/>
											}
										/>
										<InfoRow
											label="Date de commande client"
											value={date(order.date_commande_client)}
											icon={<CalendarToday />}
										/>
										<InfoRow label="Créé par" value={order.created_by_user_name} icon={<Person />} />
										<InfoRow label="Dossier créé le" value={dateTime(order.date_created)} icon={<CalendarToday />} />
									</Box>
									{canEdit &&
										actionButton(
											'Contacts fournisseurs',
											() => router.push(`${LOGISTIQUE_SUPPLIERS}?company_id=${company_id}`),
											true,
											<Business />,
										)}
								</DetailCard>
							)}
							{!needsAdoption && (
								<>
									{selectedStep === 'proforma' && (
										<DetailCard
											title="Proforma fournisseur et conformité"
											icon={<Description color="primary" />}
											action={
												canEdit && !order.is_proforma_step_complete
													? actionButton('Contrôler la proforma', () => edit('proforma'), true, <Description />)
													: undefined
											}
										>
											{!hasProformaDetails ? (
												<Typography variant="body2" color="text.secondary">
													Aucune proforma fournisseur renseignée.
												</Typography>
											) : (
												<>
													<Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
														Document fournisseur
													</Typography>
													<Box sx={grid}>
														<InfoRow label="N° de proforma fournisseur" value={order.numero_proforma_fournisseur} />
														<InfoRow
															label="Date de la proforma"
															value={date(order.date_proforma_fournisseur)}
															icon={<CalendarToday />}
														/>
														<InfoRow
															label="Montant fournisseur"
															value={money(order.montant_proforma_fournisseur, order.devise_proforma_fournisseur)}
															icon={<Payment />}
														/>
														<InfoRow
															label="Contrôle"
															value={
																order.statut_proforma_conformite === 'En attente'
																	? 'À contrôler'
																	: order.statut_proforma_conformite
															}
															icon={<CheckCircle />}
														/>
														<InfoRow label="Incoterm" value={order.incoterm} />
														<InfoRow
															label="Délai fournisseur"
															value={order.delai_proforma_jours == null ? '-' : `${order.delai_proforma_jours} jours`}
															icon={<CalendarToday />}
														/>
													</Box>
													<Divider />
													<Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
														Marchandise
													</Typography>
													<Box sx={grid}>
														<InfoRow
															label="Total des articles"
															value={hasUnconfirmedSourceLines ? '-' : money(order.cout_achat, order.devise)}
															icon={<Payment />}
														/>
														<InfoRow label="Origine de la marchandise" value={order.origine_marchandise} />
														<InfoRow label="Nature de la marchandise" value={order.nature_marchandise} />
														<InfoRow label="Poids net (kg)" value={formatNumberWithSpaces(order.poids_net, 2)} />
														<InfoRow label="Poids brut (kg)" value={formatNumberWithSpaces(order.poids_brut, 2)} />
													</Box>
													<Divider />
													<Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
														Conformité
													</Typography>
													<Box sx={grid}>
														<InfoRow
															label="Contrôle enregistré"
															value={
																order.proforma_controlee_le
																	? `${dateTime(order.proforma_controlee_le)} · ${order.proforma_controlee_par_name ?? '-'}`
																	: '-'
															}
															icon={<CheckCircle />}
														/>
														<InfoRow
															label="Proforma validée"
															value={
																order.proforma_validee_le
																	? `${dateTime(order.proforma_validee_le)} · ${order.proforma_validee_par_name ?? '-'}`
																	: '-'
															}
															icon={<CheckCircle />}
														/>
													</Box>
													{hasUnconfirmedSourceLines && (
														<Alert severity="info">
															Renseignez les quantités et les prix d’achat depuis la proforma fournisseur. Les anciennes
															valeurs ne sont pas reprises comme achats confirmés.
														</Alert>
													)}
													<Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
														{[
															['Anomalie de prix', order.ecart_prix_proforma],
															['Anomalie de quantité', order.ecart_quantite_proforma],
															['Autre anomalie', order.ecart_autre_proforma],
														].map(([label, flagged]) => (
															<Chip
																key={String(label)}
																size="small"
																variant="outlined"
																color={flagged ? 'warning' : 'default'}
																label={`${label} : ${flagged ? 'Oui' : 'Non'}`}
															/>
														))}
													</Stack>
													{!hasUnconfirmedSourceLines &&
														Math.round(Number(order.cout_achat) * 100) !==
															Math.round(Number(order.montant_proforma_fournisseur) * 100) && (
															<Alert severity={pendingProforma ? 'info' : 'warning'}>
																Dossier enregistré : total des articles {money(order.cout_achat, order.devise)}, montant
																de la proforma{' '}
																{money(order.montant_proforma_fournisseur, order.devise_proforma_fournisseur)}.{' '}
																{pendingProforma
																	? 'Consultez les montants proposés dans la demande en attente de validation.'
																	: 'Vérifiez les quantités, les prix, les remises et les frais du document.'}
															</Alert>
														)}
													{order.notes_ecarts_proforma && (
														<Alert severity={order.is_proforma_step_complete ? 'info' : 'warning'}>
															{order.notes_ecarts_proforma}
														</Alert>
													)}
												</>
											)}
										</DetailCard>
									)}
									{selectedStep === 'proforma' && !!purchaseLines?.length && (
										<SupplierPurchaseArticlesGrid lines={purchaseLines} currency={order.devise} />
									)}
									{['titre', 'paiement', 'solde'].includes(selectedStep) && bank}
									{creditCard}
									{selectedStep === 'production' && preparation}
									{selectedStep === 'expedition' && shipping}
									{selectedStep === 'transit' && transit}
									{selectedStep === 'reception' && receipt}
									{selectedStep === 'couts' && (
										<DetailCard title="Clôture et coût réel" icon={<Payment color="primary" />}>
											<Box sx={grid}>
												<InfoRow
													label="Coût d’achat"
													value={
														hasUnconfirmedSourceLines
															? '-'
															: order.devise === 'MAD'
																? money(order.cout_achat, 'MAD')
																: order.cout_achat_mad == null
																	? 'À renseigner par la comptabilité'
																	: money(order.cout_achat_mad, 'MAD')
													}
													icon={<Payment />}
												/>
												<InfoRow
													label="Livraison locale"
													value={money(order.livraison_locale, 'MAD')}
													icon={<LocalShipping />}
												/>
												<InfoRow label="Autres frais" value={money(order.autres_frais, 'MAD')} icon={<Payment />} />
												<InfoRow
													label="Coût total sans cash"
													value={
														hasUnconfirmedSourceLines
															? '-'
															: order.devise !== 'MAD' && order.cout_achat_mad == null
																? 'Coût d’achat en MAD à renseigner'
																: money(order.cout_total, 'MAD')
													}
													icon={<Payment />}
												/>
												<InfoRow
													label="Coût total avec cash"
													value={
														order.devise !== 'MAD' && order.cout_achat_mad == null
															? 'Coût d’achat en MAD à renseigner'
															: money(
																	order.cout_total_avec_cash ??
																		Number(order.cout_total) +
																			(order.autres_frais_cash_actif ? Number(order.autres_frais_cash) : 0),
																	'MAD',
																)
													}
													icon={<Payment />}
												/>
											</Box>
											{canEdit && (
												<Stack direction={mobile ? 'column' : 'row'} spacing={2}>
													{actionButton('Modifier les frais', () => edit('couts'))}
													{actionButton(
														'Clôturer le dossier',
														() => setPending('Clôture'),
														!!order.date_reelle && Number(order.solde_restant) === 0,
														<CheckCircle />,
													)}
												</Stack>
											)}
										</DetailCard>
									)}
								</>
							)}
							<Box sx={{ ...grid, gap: 2 }}>
								<LogistiqueDocumentsViewCard
									items={
										order.documents
											? order.documents
													.filter(
														(document) =>
															order.statut === 'Clôture' ||
															document.etape === selectedStep ||
															(selectedStep === 'transit' && document.champ === 'documents_originaux_file') ||
															document.etape === 'remarque',
													)
													.map((document) => ({
														field: 'justificatifs_file' as const,
														label: [document.etape_label, document.libelle].filter(Boolean).join(' · '),
														currentUrl: document.url,
													}))
											: [
													...orderFiles.filter(
														(file) =>
															order.statut === 'Clôture' ||
															{
																proforma_fournisseur_file: 'proforma',
																titre_importation_file: 'titre',
																documents_originaux_file: 'expedition',
																justificatifs_file: 'couts',
																bon_reception_file: 'reception',
															}[file.field] === selectedStep,
													),
													...(order.echeancier_paiement ?? [])
														.filter(
															(item) =>
																item.justificatif_file &&
																(order.statut === 'Clôture' ||
																	(item.declencheur === 'advance' ? 'paiement' : 'solde') === selectedStep),
														)
														.map((item) => ({
															field: 'swift_file' as const,
															label:
																item.declencheur === 'advance'
																	? 'Avance et comptabilité : Justificatif bancaire'
																	: 'Paiement et comptabilité : Justificatif bancaire',
															currentUrl: item.justificatif_file,
														})),
												]
									}
								/>
								<DetailCard
									title="Remarques"
									icon={<Notes color="primary" />}
									action={
										active && (canManage || accounting)
											? actionButton('Ajouter une remarque', () => edit('remarque'), true, <Notes />)
											: undefined
									}
								>
									{order.process_notes?.length ? (
										order.process_notes.map((entry) => (
											<Box key={entry.id}>
												<Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
													{entry.remarque}
												</Typography>
												<Typography variant="caption" color="text.secondary">
													{entry.user_name} · {dateTime(entry.date_created)} · {entry.statut}
												</Typography>
												{entry.fichier && (
													<Link href={entry.fichier} target="_blank" rel="noreferrer" sx={{ display: 'block' }}>
														Voir la pièce jointe
													</Link>
												)}
											</Box>
										))
									) : (
										<Typography variant="body2" color="text.secondary">
											Aucune remarque enregistrée.
										</Typography>
									)}
								</DetailCard>
							</Box>
							<Accordion
								disableGutters
								elevation={2}
								sx={{ borderRadius: '8px !important', '&:before': { display: 'none' } }}
							>
								<AccordionSummary
									expandIcon={<ExpandMore />}
									aria-controls="dossier-history"
									id="dossier-history-heading"
									sx={{ px: { xs: 2, sm: 2.5 }, minHeight: 64 }}
								>
									<Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
										<History color="primary" />
										<Typography variant="h6" sx={{ fontWeight: 700 }}>
											Historique
										</Typography>
										<Chip size="small" variant="outlined" label={order.events?.length ?? 0} />
									</Stack>
								</AccordionSummary>
								<AccordionDetails sx={{ px: { xs: 2, sm: 2.5 }, pb: 2.5 }}>
									<Stack spacing={2}>
										<PurchaseHistory events={order.events} />
									</Stack>
								</AccordionDetails>
							</Accordion>
						</Stack>
					)}
					{pending && order && (
						<ActionModals
							title={
								pending === 'Clôture'
									? 'Clôturer le dossier'
									: pending === 'Livraison client'
										? 'Confirmer la livraison'
										: pending === 'Annulé'
											? 'Annuler le dossier'
											: 'Rouvrir le dossier'
							}
							titleIcon={<CheckCircle />}
							body="Confirmez cette action sur le dossier."
							onClose={() => setPending(null)}
							actions={[
								{ text: 'Retour', active: false, onClick: () => setPending(null), icon: <Close />, color: '#6B6B6B' },
								{
									text: 'Confirmer',
									active: true,
									disabled: busy,
									onClick: () => {
										void run(async () => {
											if (pending === 'Annulé' || pending === 'Rouvert')
												await globalStatus({ id: order.id, data: { statut: pending } }).unwrap();
											else
												await purchase({
													id: order.id,
													data: { action: 'progression', etape: selectedStep, statut: pending },
												}).unwrap();
											setPending(null);
										});
									},
									icon: <CheckCircle />,
									color: '#1976D2',
								},
							]}
						/>
					)}
				</main>
			</NavigationBar>
		</Stack>
	);
}
