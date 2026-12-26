import type { Conditionnement } from '@/types/articleTypes';
import type { PaginationResponseType, SessionProps } from '@/types/_initTypes';
import type { TranslationDictionary } from '@/types/languageTypes';
import type { Dispatch, ReactElement, ReactNode, RefObject, SetStateAction } from 'react';

export type LogistiqueChartCardProps = {
	title: string;
	children: ReactNode;
	height?: number;
	wide?: boolean;
	infoTooltip?: string;
};

export type LogistiqueStatut =
	| 'Brouillon'
	| 'À lancer'
	| 'En cours'
	| 'En attente externe'
	| 'Bloqué'
	| 'En retard'
	| 'À clôturer'
	| 'Clôturé'
	| 'Annulé'
	| 'Rouvert';

export type LogistiqueLegacyStatut =
	| 'Réception commande'
	| 'Commande fournisseur'
	| 'Proforma'
	| "Titre d'Importation"
	| 'Validation'
	| 'Paiement demandé'
	| 'Paiement effectué'
	| 'SWIFT / Draft LC'
	| 'Envoi SWIFT / Draft LC'
	| 'Production'
	| 'Expédition'
	| 'Transit'
	| 'Dédouanement'
	| 'Réception locale'
	| 'Livraison client'
	| 'Clôture'
	| 'Annulé';

export type LogistiqueLaunchStatus = 'À lancer' | 'En cours' | 'En attente proforma' | 'Bloquée' | 'Terminée';
export type LogistiqueProformaStatus = 'En attente' | 'En contrôle' | 'Correction demandée' | 'Validée' | 'Refusée';
export type LogistiqueSupplierProformaReviewAction = 'control' | 'request_correction' | 'validate' | 'reject';

export type LogistiquePaymentStatus = 'Non demandé' | 'En attente' | 'Validé';
export type LogistiqueEmailDeliveryStatus =
	'Non demandé' | 'Historique non vérifié' | 'En attente' | 'Envoi en cours' | 'Envoyé' | 'Échec';
export type LogistiqueImportTitleStatus = 'À préparer' | "Titre d'import validé – En attente de paiement";
export type LogistiqueBankPaymentStatus =
	'À préparer' | 'En validation' | 'Banque en cours' | 'Exécuté' | 'Confirmé' | 'Partiel' | 'Bloqué';
export type LogistiqueAccountingPaymentStatus =
	'Paiement à traiter' | 'Paiement en cours' | 'Paiement effectué – Justificatif à joindre' | 'Paiement validé';
export type LogistiquePaymentMethod = '' | 'LC' | 'Virement' | 'Remise documentaire';
export type LogistiqueOriginalDocumentStatus = '' | 'Demandé' | 'Réceptionné' | 'Retourné pour correction' | 'Refusé';
export type LogistiqueDocumentField =
	| 'titre_importation_file'
	| 'proforma_fournisseur_file'
	| 'justificatifs_file'
	| 'swift_file'
	| 'documents_originaux_file'
	| 'bon_reception_file';

export type LogistiqueLine = {
	conditionnements?: Conditionnement[];
	conditionnement?: Conditionnement | null;
	photo?: string | null;
	categorie_name?: string | null;
	unite_name?: string | null;
	type_article?: string;
	id: number;
	proforma: number | null;
	source_line?: number | null;
	proforma_numero: string;
	client: number | null;
	client_name: string | null;
	article: number;
	article_reference: string;
	designation: string;
	marque_name: string;
	project_reference: string;
	quantity: number | string;
	received_quantity: number | string;
	remaining_quantity: number | string;
	expected_emplacement: number | null;
	expected_emplacement_name: string | null;
	incoming_active: boolean;
	prix_achat: number | string;
	devise_prix_achat: string;
	prix_vente: number | string;
	devise_prix_vente: string;
	total_achat: number | string;
};

export type LogistiqueEvent = {
	id: number;
	action: string;
	old_value: string;
	new_value: string;
	old_value_since?: string | null;
	new_value_since?: string | null;
	note: string;
	user: number | null;
	user_name: string | null;
	date_created: string;
};

export type LogistiqueProcessNote = {
	id: number;
	statut: string;
	remarque: string;
	fichier: string | null;
	user: number | null;
	user_name: string | null;
	date_created: string;
};

export type LogistiqueProformaDetail = {
	id: number;
	numero_facture: string;
	client_name: string | null;
	fournisseur: string;
	fournisseur_email: string;
	project_reference: string;
	date_facture: string;
	total_ttc_apres_remise: number | string;
	devise: string;
};

export type LogistiquePaymentInstallment = {
	declencheur?: string;
	demandee_le?: string | null;
	notification_createur_envoyee_le?: string | null;
	notification_createur_erreur?: string;
	id: number;
	date_echeance: string;
	montant_prevu: number | string;
	pourcentage: number | string;
	devise: string;
	statut_traitement: LogistiqueAccountingPaymentStatus;
	date_paiement: string | null;
	montant_paye: number | string;
	banque: string;
	reference_bancaire: string;
	methode_paiement: LogistiquePaymentMethod;
	commentaire: string;
	justificatif_file: string | null;
	justificatif_facultatif?: boolean;
	execution_enregistree_le: string | null;
	execution_enregistree_par: number | null;
	execution_enregistree_par_name: string | null;
	paiement_valide_le: string | null;
	paiement_valide_par: number | null;
	paiement_valide_par_name: string | null;
	preuve_email_statut: LogistiqueEmailDeliveryStatus;
	preuve_email_destinataire: string;
	preuve_email_erreur: string;
	preuve_email_tentatives: number;
	preuve_email_relance_disponible: boolean;
	preuve_email_demandee_par: number | null;
	preuve_envoyee_fournisseur_le: string | null;
	reception_confirmee_le: string | null;
	reception_confirmee_par: number | null;
	reception_confirmee_par_name: string | null;
};

export type LogistiqueOrder = {
	date_validite_titre_du?: string;
	date_validite_titre_au?: string;
	cout_achat_mad?: number | string | null;
	autres_frais_virement_actif?: boolean;
	autres_frais_virement?: string;
	description_frais_virement?: string;
	autres_frais_cash_actif?: boolean;
	autres_frais_cash?: string;
	description_frais_cash?: string;
	cout_total_avec_cash?: number | string;
	bon_reception_file?: string | null;
	documents?: { champ?: string; etape: string; etape_label: string; libelle?: string; nom: string; url: string }[];
	change_requests?: {
		id: number;
		etape: string;
		remarque: string;
		has_proposal?: boolean;
		totaux_proposes?: { articles: string; proforma: string; devise: string } | null;
		changes?: { field: string; label: string; before: string; after: string; file_url?: string }[];
		statut: 'pending' | 'approved' | 'rejected' | 'applied';
		demandeur: number;
		responsable: number;
		demandeur_name: string;
		date_created: string;
	}[];
	created_by_user?: number | null;
	workflow_version?: number;
	can_adopt_supplier_workflow?: boolean;
	condition_achat?: string;
	date_commande_client?: string | null;
	date_debut_production?: string | null;
	date_expedition_prevue?: string | null;
	production_confirmee_le?: string | null;
	date_expedition_reelle?: string | null;
	date_arrivee_maroc?: string | null;
	documents_remis_banque_le?: string | null;
	workflow?: {
		etape_courante?: string;
		etapes?: { key: string; label: string; completed: boolean; accessible: boolean; payment_ids?: number[] }[];
		prochaine_action?: string;
		preparation_possible?: boolean;
		proforma_total_editable?: boolean;
		proforma_condition_editable?: boolean;
		proforma_lines_editable?: boolean;
		raison_preparation?: string;
		conditions?: { value: string; label: string }[];
		paiements?: { id: number; declencheur: string; demande_possible: boolean; raison_attente: string }[];
	};
	id: number;
	company: number;
	numero_commande: string;
	fournisseur_record?: number | null;
	fournisseur: string;
	fournisseur_email: string;
	marque: number | null;
	marque_name: string | null;
	marques: number[];
	marques_names: string[];
	devise: string;
	incoterm: string;
	incoterm_record?: number | null;
	origine_marchandise_record?: number | null;
	nature_marchandise_record?: number | null;
	transport: string;
	conditions_paiement: string;
	description: string;
	responsable: number | null;
	responsable_name: string | null;
	date_prevue: string | null;
	date_reelle: string | null;
	statut: LogistiqueLegacyStatut;
	statut_global: LogistiqueStatut;
	statut_commande_lancement: LogistiqueLaunchStatus;
	proforma_demandee_le: string | null;
	proforma_demandee_par: number | null;
	proforma_demandee_par_name: string | null;
	prochaine_relance_proforma: string | null;
	is_launch_step_complete: boolean;
	statut_proforma_conformite: LogistiqueProformaStatus;
	numero_proforma_fournisseur: string;
	date_proforma_fournisseur: string | null;
	montant_proforma_fournisseur: number | string;
	devise_proforma_fournisseur: string;
	delai_proforma_jours: number | null;
	ecart_prix_proforma: boolean;
	ecart_quantite_proforma: boolean;
	ecart_autre_proforma: boolean;
	notes_ecarts_proforma: string;
	proforma_controlee_le: string | null;
	proforma_controlee_par: number | null;
	proforma_controlee_par_name: string | null;
	proforma_validee_le: string | null;
	proforma_validee_par: number | null;
	proforma_validee_par_name: string | null;
	is_proforma_step_complete: boolean;
	poids_net: number | string;
	poids_brut: number | string;
	volume: number | string;
	origine_marchandise: string;
	nature_marchandise: string;
	numero_domiciliation: string;
	banque: string;
	montant_titre_importation: number | string;
	devise_titre_importation: string;
	date_titre_importation: string | null;
	date_validation_titre_importation: string | null;
	statut_titre_importation: LogistiqueImportTitleStatus;
	methode_paiement: LogistiquePaymentMethod;
	avance_pourcentage: number | string | null;
	statut_paiement: LogistiquePaymentStatus;
	statut_banque_paiement: LogistiqueBankPaymentStatus;
	statut_traitement_paiement: LogistiqueAccountingPaymentStatus;
	paiement_assigne_a: number | null;
	paiement_assigne_a_name: string | null;
	demande_paiement_envoyee_le: string | null;
	demande_paiement_envoyee_par: number | null;
	demande_paiement_envoyee_par_name: string | null;
	demande_paiement_email_statut: LogistiqueEmailDeliveryStatus;
	demande_paiement_email_destinataires: string[];
	demande_paiement_email_erreur: string;
	demande_paiement_email_tentatives: number;
	demande_paiement_email_relance_disponible: boolean;
	paiement_valide_le: string | null;
	paiement_valide_par: number | null;
	paiement_valide_par_name: string | null;
	date_paiement: string | null;
	montant_paiement: number | string;
	devise_paiement: string;
	banque_paiement: string;
	reference_paiement: string;
	commentaire_paiement: string;
	date_upload_swift: string | null;
	swift_envoye_fournisseur_le: string | null;
	paiement_confirme_reception_le: string | null;
	paiement_confirme_reception_par: number | null;
	solde_restant: number | string;
	cout_achat: number | string;
	cout_transport: number | string;
	frais_transit: number | string;
	frais_douane: number | string;
	tva: number | string;
	livraison_locale: number | string;
	autres_frais: number | string;
	cout_total: number | string;
	titre_importation_file: string | null;
	proforma_fournisseur_file: string | null;
	justificatifs_file: string | null;
	swift_file: string | null;
	documents_originaux_file: string | null;
	documents_originaux_requis: boolean;
	statut_documents_originaux: LogistiqueOriginalDocumentStatus;
	created_by_user_name: string | null;
	date_created: string;
	date_updated: string;
	proformas_count: number;
	lignes_count: number;
	clients_display: string;
	projects_display: string;
	alerts: string[];
	receptions?: {
		id: number;
		reference: string;
		note: string;
		status: string;
		date_created: string;
		date_validated: string | null;
		created_by_name?: string | null;
		validated_by_name?: string | null;
	}[];
	lignes?: LogistiqueLine[];
	events?: LogistiqueEvent[];
	proformas_detail?: LogistiqueProformaDetail[];
	echeancier_paiement?: LogistiquePaymentInstallment[];
	credit_documentaire?: {
		demande_le: string;
		demande_par: number | null;
		comptable: number | null;
		comptable_name: string | null;
		ouvert_le: string | null;
		ouvert_par: number | null;
		accuse_ouverture_file: string | null;
		transmis_fournisseur_le: string | null;
		transmis_par: number | null;
	} | null;
	process_notes?: LogistiqueProcessNote[];
};

export type LogistiqueStats = {
	commandes_en_cours: number;
	total_commandes: number;
	retards: number;
	paiements_en_attente: number;
	livraisons: number;
	couts_logistiques: number | string;
	swift_manquant: number;
	documents_non_recus: number;
	transit_non_lance: number;
	kpi_fournisseurs: Array<{
		fournisseur: string;
		total_commandes: number;
		cout_total: number | string;
	}>;
	fournisseurs: Array<{
		fournisseur: string;
	}>;
	kpi_marques: Array<{
		marque: number;
		marque__nom: string;
		total_commandes: number;
		cout_total: number | string;
	}>;
	marques: Array<{
		id: number;
		nom: string;
	}>;
	statuts_workflow: Array<{
		statut: LogistiqueStatut;
		total: number;
	}>;
	statuts_paiement: Array<{
		statut_paiement: LogistiquePaymentStatus;
		total: number;
	}>;
	couts_detail: {
		achat: number | string;
		transport: number | string;
		transit: number | string;
		douane: number | string;
		tva: number | string;
		livraison_locale: number | string;
		autres: number | string;
		total: number | string;
	};
	monthly_flow: Array<{
		month: string;
		commandes: number;
		livraisons: number;
		paiements: number;
		cout_total: number | string;
	}>;
};

export type LogistiqueListResponse = PaginationResponseType<LogistiqueOrder> & {
	stats: LogistiqueStats;
};

export type LogistiqueCreateResponse = {
	created: number;
	orders: LogistiqueOrder[];
};

export type LogistiqueResponsibleOption = {
	id: number;
	first_name: string;
	last_name: string;
	email: string;
	role: string;
	label: string;
};

export type LogistiqueSourcePreviewProforma = {
	id: number;
	numero_facture: string;
	source_devis: number | null;
	source_devis_numero: string;
	client_name: string;
	fournisseur: string;
	fournisseur_email: string;
	project_reference: string;
	date_facture: string;
	total_ttc_apres_remise: number | string;
	devise: string;
};

export type LogistiqueSourcePreview = {
	proformas: LogistiqueSourcePreviewProforma[];
	fournisseur: string;
	fournisseur_email: string;
	devise: string;
	articles_count: number;
	total_quantity: number | string;
	total_achat: number | string;
};

export type LogistiqueSupplier = {
	id: number;
	company: number;
	nom: string;
	email: string;
	marques?: number[];
	marques_names?: string[];
	date_created: string;
	date_updated: string;
	fournisseur: string;
	fournisseur_email: string;
	total_dossiers: number;
	derniere_activite: string;
};

export type LogistiqueSupplierDeleteDialogProps = {
	supplier: LogistiqueSupplier;
	onClose: () => void;
	onDeleted: () => void;
	beforeDelete?: () => void;
};

export type LogistiqueFormValues = {
	bon_reception_file?: File | null;
	correction_remarque?: string;
	proformas: number[];
	fournisseur: string;
	devise: string;
	incoterm: string;
	transport: string;
	conditions_paiement: string;
	description: string;
	marques: number[];
	responsable: string;
	date_prevue: string;
	date_reelle: string;
	statut: LogistiqueLegacyStatut;
	poids_net: string;
	poids_brut: string;
	volume: string;
	origine_marchandise: string;
	nature_marchandise: string;
	numero_domiciliation: string;
	banque: string;
	montant_titre_importation: string;
	devise_titre_importation: string;
	date_titre_importation: string;
	date_validation_titre_importation: string;
	statut_titre_importation: LogistiqueImportTitleStatus;
	methode_paiement: LogistiquePaymentMethod;
	avance_pourcentage: string;
	date_paiement: string;
	montant_paiement: string;
	devise_paiement: string;
	banque_paiement: string;
	reference_paiement: string;
	commentaire_paiement: string;
	cout_transport: string;
	frais_transit: string;
	frais_douane: string;
	tva: string;
	livraison_locale: string;
	autres_frais: string;
	titre_importation_file: File | null;
	proforma_fournisseur_file: File | null;
	justificatifs_file: File | null;
	swift_file: File | null;
	documents_originaux_file: File | null;
	documents_originaux_requis: boolean;
	statut_documents_originaux: LogistiqueOriginalDocumentStatus;
};

export type LogistiqueDashboardDashboardContentProps = SessionProps & {
	company_id: number;
};

export type LogistiqueDocumentItem = {
	field: LogistiqueDocumentField;
	label: string;
	error?: string;
	file?: File | null;
	currentUrl?: string | null;
	multiple?: {
		files: File[];
		currentUrls: string[];
		numberedLabel: string;
		onChange: Dispatch<SetStateAction<File[]>>;
	};
};

export type LogistiqueDocumentsFormCardProps = {
	title?: string;
	items: LogistiqueDocumentItem[];
	selectedField: LogistiqueDocumentField;
	onSelectedFieldChangeAction: (field: LogistiqueDocumentField) => void;
	onFileChangeAction: (field: LogistiqueDocumentField, file: File | null) => void;
	onClearFileAction: (field: LogistiqueDocumentField) => void;
	isLoading?: boolean;
	accept?: string;
};

export type LogistiqueDocumentsViewCardProps = {
	items: LogistiqueDocumentItem[];
	isLoading?: boolean;
};

export type AttachmentRowProps = {
	icon: ReactNode;
	title: string;
	subtitle: string;
	actions: ReactNode;
};

export interface LogistiqueFormProps extends SessionProps {
	company_id: number;
	id?: number;
}

export type LogistiqueFormFormCardProps = {
	title: string;
	icon: ReactNode;
	children: ReactNode;
};

export interface LogistiqueListFormikContentProps extends SessionProps {
	company_id: number;
	role: string;
}

export interface LogistiqueViewProps extends SessionProps {
	company_id: number;
	id: number;
}

export type LogistiqueViewInfoRowProps = {
	icon: ReactNode;
	label: string;
	value: string | number | null | undefined | ReactNode;
};

export type LogistiqueViewDetailCardProps = {
	title: string;
	icon: ReactNode;
	children: ReactNode;
};

export type LogistiqueHistoricalDetailsProps = {
	workflowSteps: string[];
	selectedStep: number;
	t: TranslationDictionary;
	order: LogistiqueOrder | undefined;
	sourceOrderDates: string;
	canManage: boolean;
	isOrderCancelled: boolean;
	setLaunchStatusDraft: Dispatch<SetStateAction<LogistiqueLaunchStatus>>;
	setShowLaunchStatusModal: Dispatch<SetStateAction<boolean>>;
	isRecordingProformaRequest: boolean;
	setShowProformaRequestModal: Dispatch<SetStateAction<boolean>>;
	targetQuantity: number;
	targetPriceLines: ReactElement[];
	isReviewingSupplierProforma: boolean;
	openSupplierProformaReview: () => void;
	documentLabels: Record<LogistiqueDocumentField, string>;
	isOrderResponsible: boolean;
	isRetryingPaymentEmail: boolean;
	handleRetryPaymentEmail: () => Promise<void>;
	openPaymentRequest: () => void;
	hasCompleteImportTitle: boolean;
	canProcessAssignedPayment: boolean;
	handleStartPayment: (installment: LogistiquePaymentInstallment) => Promise<void>;
	openPaymentExecution: (installment: LogistiquePaymentInstallment) => void;
	openPaymentValidation: (installment: LogistiquePaymentInstallment) => void;
	isUpdatingProofEmail: boolean;
	handleProofEmailStatus: (installment: LogistiquePaymentInstallment, emailSent: boolean) => Promise<void>;
	handleConfirmReceipt: (installment: LogistiquePaymentInstallment) => Promise<void>;
	setShowRejectModal: Dispatch<SetStateAction<boolean>>;
	canStartSupplierPreparation: boolean;
	isChangingWorkflowStatus: boolean;
	handleStartSupplierPreparation: () => Promise<void>;
	company_id: number;
	events: LogistiqueEvent[];
	processRemark: string;
	setProcessRemark: Dispatch<SetStateAction<string>>;
	processFile: File | null;
	processFileInputRef: RefObject<HTMLInputElement | null>;
	setProcessFile: Dispatch<SetStateAction<File | null>>;
	isAddingProcessNote: boolean;
	handleAddProcessNote: () => Promise<void>;
};

export type LogistiqueHistoricalLaunchStatusDialogProps = {
	t: TranslationDictionary;
	setShowLaunchStatusModal: Dispatch<SetStateAction<boolean>>;
	handleLaunchStatusChange: () => Promise<void>;
	isChangingLaunchStatus: boolean;
	launchStatusDraft: LogistiqueLaunchStatus;
	setLaunchStatusDraft: Dispatch<SetStateAction<LogistiqueLaunchStatus>>;
};

export type LogistiqueHistoricalProformaRequestDialogProps = {
	t: TranslationDictionary;
	setShowProformaRequestModal: Dispatch<SetStateAction<boolean>>;
	nextProformaFollowUp: string;
	handleRecordProformaRequest: () => Promise<void>;
	isRecordingProformaRequest: boolean;
	setNextProformaFollowUp: Dispatch<SetStateAction<string>>;
};

export type LogistiqueHistoricalProformaReviewDialogProps = {
	t: TranslationDictionary;
	setShowProformaReviewModal: Dispatch<SetStateAction<boolean>>;
	handleSupplierProformaReview: () => Promise<void>;
	hasRequiredProformaData: boolean;
	isProformaDecisionValid: boolean;
	isReviewingSupplierProforma: boolean;
	targetQuantity: number;
	order: LogistiqueOrder | undefined;
	targetPriceLines: ReactElement[];
	supplierProformaData: {
		numero_proforma_fournisseur: string;
		date_proforma_fournisseur: string;
		montant_proforma_fournisseur: string;
		devise_proforma_fournisseur: string;
		incoterm: string;
		conditions_paiement: string;
		delai_proforma_jours: string;
		ecart_prix_proforma: boolean;
		ecart_quantite_proforma: boolean;
		ecart_autre_proforma: boolean;
		notes_ecarts_proforma: string;
	};
	setSupplierProformaData: Dispatch<
		SetStateAction<LogistiqueHistoricalProformaReviewDialogProps['supplierProformaData']>
	>;
	proformaDecision: 'En contrôle' | 'Correction demandée' | 'Validée' | 'Refusée';
	setProformaDecision: Dispatch<SetStateAction<'En contrôle' | 'Correction demandée' | 'Validée' | 'Refusée'>>;
	hasProformaVariance: boolean;
	supplierProformaFile: File | null;
	setSupplierProformaFile: Dispatch<SetStateAction<File | null>>;
};

export type LogistiqueHistoricalRequestPaymentDialogProps = {
	t: TranslationDictionary;
	setShowRequestPaymentModal: Dispatch<SetStateAction<boolean>>;
	hasCompleteImportTitle: boolean;
	hasCompletePaymentSchedule: boolean;
	handleRequestPayment: () => Promise<void>;
	paymentSchedule: { date_echeance: string; pourcentage: string }[];
	setPaymentSchedule: Dispatch<SetStateAction<LogistiqueHistoricalRequestPaymentDialogProps['paymentSchedule']>>;
	scheduledPercentage: number;
};

export type LogistiqueHistoricalPaymentExecutionDialogProps = {
	t: TranslationDictionary;
	setShowExecutionModal: Dispatch<SetStateAction<boolean>>;
	setSelectedInstallment: Dispatch<SetStateAction<LogistiquePaymentInstallment | null>>;
	hasCompletePaymentData: boolean;
	handleRecordPaymentExecution: () => Promise<void>;
	paymentData: {
		date_paiement: string;
		montant_paiement: string;
		devise_paiement: string;
		banque_paiement: string;
		reference_paiement: string;
		methode_paiement: LogistiquePaymentMethod;
		commentaire_paiement: string;
	};
	setPaymentData: Dispatch<SetStateAction<LogistiqueHistoricalPaymentExecutionDialogProps['paymentData']>>;
};

export type LogistiqueHistoricalPaymentValidationDialogProps = {
	t: TranslationDictionary;
	setShowValidateModal: Dispatch<SetStateAction<boolean>>;
	setSelectedInstallment: Dispatch<SetStateAction<LogistiquePaymentInstallment | null>>;
	setSwiftProofFile: Dispatch<SetStateAction<File | null>>;
	swiftProofFile: File | null;
	handleValidatePayment: () => Promise<void>;
	swiftProofInputRef: RefObject<HTMLInputElement | null>;
};

export type LogistiqueHistoricalPaymentRejectionDialogProps = {
	t: TranslationDictionary;
	setShowRejectModal: Dispatch<SetStateAction<boolean>>;
	handleRejectPayment: () => Promise<void>;
	rejectNote: string;
	setRejectNote: Dispatch<SetStateAction<string>>;
};

export type LogistiqueHistoricalPaymentProps = Pick<
	LogistiqueHistoricalDetailsProps,
	| 't'
	| 'order'
	| 'isOrderResponsible'
	| 'isRetryingPaymentEmail'
	| 'handleRetryPaymentEmail'
	| 'isOrderCancelled'
	| 'openPaymentRequest'
	| 'hasCompleteImportTitle'
	| 'canProcessAssignedPayment'
	| 'handleStartPayment'
	| 'openPaymentExecution'
	| 'openPaymentValidation'
	| 'isUpdatingProofEmail'
	| 'handleProofEmailStatus'
	| 'handleConfirmReceipt'
	| 'setShowRejectModal'
	| 'canStartSupplierPreparation'
	| 'isChangingWorkflowStatus'
	| 'handleStartSupplierPreparation'
>;
