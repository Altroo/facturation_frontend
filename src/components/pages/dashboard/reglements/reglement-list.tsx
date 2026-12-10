'use client';

import { showPdfError } from '@/utils/pdfErrors';

import { extractApiErrorMessage, formatDate, formatNumberWithSpaces, runWithCleanup } from '@/utils/helpers';
import { type FC, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Button, Chip, Divider, Typography } from '@mui/material';
import CurrencyToggle from '@/components/shared/currencyToggle/currencyToggle';
import {
	Add as AddIcon,
	AttachMoney as AttachMoneyIcon,
	Cancel as CancelIcon,
	CheckCircle as CheckCircleIcon,
	Close as CloseIcon,
	Delete as DeleteIcon,
	Edit as EditIcon,
	Print as PrintIcon,
	Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { GridColDef, GridFilterModel, GridLogicOperator, GridRenderCellParams } from '@mui/x-data-grid';
import Styles from '@/styles/dashboard/dashboard.module.sass';
import { useInitAccessToken } from '@/contexts/InitContext';
import { fetchPdfBlob } from '@/utils/apiHelpers';
import {
	useBulkDeleteReglementsMutation,
	useDeleteReglementMutation,
	useGetReglementsListQuery,
	usePatchReglementStatutMutation,
} from '@/store/services/reglement';
import { CLIENTS_VIEW, REGLEMENT_PDF, REGLEMENTS_ADD, REGLEMENTS_EDIT, REGLEMENTS_VIEW } from '@/utils/routes';
import DarkTooltip from '@/components/htmlElements/tooltip/darkTooltip/darkTooltip';
import TextButton from '@/components/htmlElements/buttons/textButton/textButton';
import type { SessionProps } from '@/types/_initTypes';
import type {
	ReglementListFormikContentProps as FormikContentProps,
	ReglementListResponseType,
	ReglementStatutType,
} from '@/types/reglementTypes';
import PaginatedDataGrid from '@/components/shared/paginatedDataGrid/paginatedDataGrid';
import { useDataGridPagination } from '@/components/shared/paginatedDataGrid/useDataGridPagination';
import ActionModals from '@/components/htmlElements/modals/actionModal/actionModals';
import type { ReglementClass } from '@/models/classes';
import { getUserCompaniesState } from '@/store/selectors';
import { useAppSelector, useLanguage, useToast } from '@/utils/hooks';
import { useGetModePaiementListQuery } from '@/store/services/parameter';
import type { ChipFilterConfig } from '@/types/uiTypes';
import ChipSelectFilterBar from '@/components/shared/chipSelectFilter/chipSelectFilterBar';
import { createDropdownFilterOperators } from '@/components/shared/dropdownFilter/dropdownFilter';
import { createDateRangeFilterOperator } from '@/components/shared/dateRangeFilter/dateRangeFilterOperator';
import { createNumericFilterOperators } from '@/components/shared/numericFilter/numericFilterOperator';
import CompanyDocumentsWrapperList from '@/components/pages/dashboard/shared/company-documents-list/companyDocumentsWrapperList';
import DashboardStatCard from '@/components/shared/dashboardStatCard/dashboardStatCard';
import PdfLanguageModal from '@/components/shared/pdfLanguageModal/pdfLanguageModal';
import { useGetCompanyQuery } from '@/store/services/company';
import MobileActionsMenu from '@/components/shared/mobileActionsMenu/mobileActionsMenu';
import { canAddPayment } from '@/utils/permissions';

const FormikContent: FC<FormikContentProps> = (props: FormikContentProps) => {
	const { session, company_id, role } = props;
	const { onSuccess, onError, onInfo } = useToast();
	const { t } = useLanguage();
	const statutFilterOptions = [
		{ value: 'Valide', label: t.reglements.statusValide, color: 'success' as const },
		{ value: 'Annulé', label: t.reglements.statusAnnule, color: 'error' as const },
	];
	const router = useRouter();
	const token = useInitAccessToken(session);
	const companies = useAppSelector(getUserCompaniesState);
	const selectedCompany = companies?.find((company) => company.id === company_id);
	const canChangeDocumentStatus = selectedCompany?.can_change_document_status === true;

	const { data: companyData } = useGetCompanyQuery({ id: company_id }, { skip: !token });
	const usesForeignCurrency = companyData?.uses_foreign_currency === true;

	const [paginationModel, setPaginationModel, sorting] = useDataGridPagination(10, { company_id });
	const [searchTerm, setSearchTerm] = useState<string>('');
	const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [], logicOperator: GridLogicOperator.And });
	const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
	const [selectedId, setSelectedId] = useState<number | null>(null);
	const [selectedDevise, setSelectedDevise] = useState<'MAD' | 'EUR' | 'USD'>('MAD');

	// Reset to MAD when company changes or doesn't use foreign currency
	useEffect(() => {
		if (!usesForeignCurrency) {
			setSelectedDevise('MAD');
		}
	}, [company_id, usesForeignCurrency]);

	const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
	const [cancelTarget, setCancelTarget] = useState<number | null>(null);

	const [showLanguageModal, setShowLanguageModal] = useState<boolean>(false);
	const [printReglementId, setPrintReglementId] = useState<number | null>(null);
	const [customFilterParams, setCustomFilterParams] = useState<Record<string, string>>({});
	const [chipFilterParams, setChipFilterParams] = useState<Record<string, string>>({});

	// Bulk selection state
	const [selectedIds, setSelectedIds] = useState<number[]>([]);
	const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);

	const { data: modePaiement } = useGetModePaiementListQuery({ company_id }, { skip: !token });

	const chipFilters: ChipFilterConfig[] = [
		{
			key: 'mode_reglement',
			label: t.reglements.filterModeReglement,
			paramName: 'mode_reglement_ids',
			options: modePaiement ?? [],
		},
	];

	const mergedFilterParams = { ...chipFilterParams, ...customFilterParams };

	const {
		data: rawData,
		isLoading,
		refetch,
	} = useGetReglementsListQuery(
		{
			company_id,
			with_pagination: true,
			page: paginationModel.page + 1,
			pageSize: paginationModel.pageSize,
			ordering: sorting.ordering,
			search: searchTerm,
			...mergedFilterParams,
		},
		{ skip: !token },
	);
	const data = rawData as ReglementListResponseType | undefined;

	const clientFilterOptions = (() => {
		if (!data?.results) return [];
		const objectMap = new Map<number, string>();
		data.results.forEach((reglement) => {
			if (reglement.client && reglement.client_name) {
				objectMap.set(reglement.client, reglement.client_name);
			}
		});
		return Array.from(objectMap.entries()).map(([, name]) => ({
			value: name,
			label: name,
		}));
	})();

	const [deleteRecord] = useDeleteReglementMutation();
	const [bulkDeleteReglements] = useBulkDeleteReglementsMutation();
	const [patchStatut] = usePatchReglementStatutMutation();

	const deleteHandler = async () => {
		await runWithCleanup(
			async () => {
				try {
					await deleteRecord({ id: selectedId! }).unwrap();
					onSuccess(t.reglements.deleteSuccess);
					refetch();
				} catch (err) {
					onError(extractApiErrorMessage(err, t.reglements.deleteError));
				}
			},
			() => {
				setShowDeleteModal(false);
			},
		);
	};

	const deleteModalActions = [
		{
			text: t.common.cancel,
			active: false,
			onClick: () => setShowDeleteModal(false),
			icon: <CloseIcon />,
			color: '#6B6B6B',
		},
		{ text: t.common.delete, active: true, onClick: deleteHandler, icon: <DeleteIcon />, color: '#D32F2F' },
	];

	const showDeleteModalCall = (id: number) => {
		setSelectedId(id);
		setShowDeleteModal(true);
	};

	const handleSelectionChange = (ids: number[]) => {
		setSelectedIds(ids);
	};

	const bulkDeleteHandler = async () => {
		await runWithCleanup(
			async () => {
				try {
					await bulkDeleteReglements({ ids: selectedIds }).unwrap();
					onSuccess(t.reglements.bulkDeleteSuccess(selectedIds.length));
				} catch (err) {
					onError(extractApiErrorMessage(err, t.reglements.bulkDeleteError));
				}
			},
			() => {
				setSelectedIds([]);
				setShowBulkDeleteModal(false);
				refetch();
			},
		);
	};

	const bulkDeleteModalActions = [
		{
			text: t.common.cancel,
			active: false,
			onClick: () => setShowBulkDeleteModal(false),
			icon: <CloseIcon />,
			color: '#6B6B6B',
		},
		{
			text: t.reglements.bulkDeleteBtn(selectedIds.length),
			active: true,
			onClick: bulkDeleteHandler,
			icon: <DeleteIcon />,
			color: '#D32F2F',
		},
	];

	const cancelHandler = async () => {
		if (!cancelTarget) return;
		if (!canChangeDocumentStatus) return;
		await runWithCleanup(
			async () => {
				try {
					await patchStatut({
						id: cancelTarget,
						data: { statut: 'Annulé' as ReglementStatutType },
					}).unwrap();
					onSuccess(t.reglements.cancelSuccess);
					refetch();
				} catch {
					onError(t.reglements.cancelError);
				}
			},
			() => {
				setShowCancelModal(false);
				setCancelTarget(null);
			},
		);
	};

	const cancelModalActions = [
		{
			text: t.common.close,
			active: false,
			onClick: () => {
				setShowCancelModal(false);
				setCancelTarget(null);
			},
			icon: <CloseIcon />,
			color: '#6B6B6B',
		},
		{
			text: t.reglements.cancelBtn,
			active: true,
			onClick: cancelHandler,
			icon: <CancelIcon />,
			color: '#D32F2F',
		},
	];

	const showCancelModalCall = (id: number) => {
		setCancelTarget(id);
		setShowCancelModal(true);
	};

	const handlePrint = (reglementId: number) => {
		setPrintReglementId(reglementId);
		setShowLanguageModal(true);
	};

	const handleLanguageSelect = async (language: 'fr' | 'en' | 'nl') => {
		setShowLanguageModal(false);

		if (!printReglementId) {
			return;
		}

		if (!token) {
			onError(t.errors.authRequired);
			return;
		}

		await runWithCleanup(
			async () => {
				try {
					const url = REGLEMENT_PDF(printReglementId, company_id, language);
					const blob = await fetchPdfBlob(url, token);
					const blobUrl = window.URL.createObjectURL(blob);
					window.open(blobUrl, '_blank');

					setTimeout(() => {
						window.URL.revokeObjectURL(blobUrl);
					}, 60_000);
				} catch (error) {
					showPdfError(error, onError, onInfo, t.pdf.translationPending, t.errors.documentOpenError);
				}
			},
			() => {
				setPrintReglementId(null);
			},
		);
	};

	const handleLanguageModalClose = () => {
		setShowLanguageModal(false);
		setPrintReglementId(null);
	};

	const columns: GridColDef[] = [
		{
			field: 'facture_client_numero',
			headerName: t.reglements.colNumeroFacture,
			flex: 1,
			minWidth: 120,
			renderCell: (params: GridRenderCellParams<ReglementClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'client_name',
			headerName: t.reglements.colClient,
			flex: 1.5,
			minWidth: 150,
			filterOperators: createDropdownFilterOperators(
				clientFilterOptions,
				t.documentList.allClients,
				undefined,
				t.filterPanel.is,
			),
			renderCell: (params: GridRenderCellParams<ReglementClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						<TextButton
							buttonText={params.value}
							onClick={() => router.push(CLIENTS_VIEW(params.row.client as number, company_id))}
							cssClass={Styles.textButton}
						/>
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'mode_reglement_name',
			valueFormatter: (value: string) => value || '-',
			headerName: t.reglements.colModeReglement,
			flex: 1.2,
			minWidth: 120,
			renderCell: (params: GridRenderCellParams<ReglementClass>) => (
				<DarkTooltip title={params.value || '-'}>
					<Typography variant="body2" noWrap>
						{params.value || '-'}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'montant',
			valueFormatter: (_value, row) => formatNumberWithSpaces(row.montant, 2) + ' ' + (row.devise || 'MAD'),
			headerName: t.reglements.colMontant,
			flex: 1,
			minWidth: 100,
			filterOperators: createNumericFilterOperators(),
			renderCell: (params: GridRenderCellParams<ReglementClass>) => {
				const devise = params.row.devise || 'MAD';
				const formattedValue = `${formatNumberWithSpaces(params.value, 2)} ${devise}`;
				return (
					<DarkTooltip title={formattedValue}>
						<Typography
							variant="body2"
							noWrap
							color="primary"
							sx={{
								fontWeight: 600,
							}}
						>
							{formattedValue}
						</Typography>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'date_reglement',
			valueFormatter: (value: string | null) => formatDate(value),
			headerName: t.reglements.colDateReglement,
			flex: 1.5,
			minWidth: 150,
			filterOperators: createDateRangeFilterOperator(t.filterPanel.between),
			renderCell: (params: GridRenderCellParams<ReglementClass>) => {
				const formatted = formatDate(params.value as string | null);
				return (
					<DarkTooltip title={formatted}>
						<Typography variant="body2" noWrap>
							{formatted}
						</Typography>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'statut',
			valueFormatter: (value: string) => value === 'Valide' ? t.reglements.statusValide : t.reglements.statusAnnule,
			headerName: t.reglements.colStatut,
			flex: 0.8,
			minWidth: 100,
			filterOperators: createDropdownFilterOperators(
				statutFilterOptions,
				t.reglements.allStatuts,
				true,
				t.filterPanel.is,
			),
			renderCell: (params: GridRenderCellParams<ReglementClass>) => {
				const statut = params.value as string;
				const isValid = statut === 'Valide';
				const label = isValid ? t.reglements.statusValide : t.reglements.statusAnnule;
				return (
					<DarkTooltip title={label}>
						<Chip label={label} size="small" color={isValid ? 'success' : 'error'} variant="outlined" />
					</DarkTooltip>
				);
			},
		},
		{
			field: 'actions',
			headerName: t.common.actions,
			flex: 2,
			minWidth: 200,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams<ReglementClass>) => {
				const isValid = params.row.statut === 'Valide';
				const actions = [];

				// View action - available for all roles
				if (role === 'Caissier' || role === 'Comptable' || role === 'Commercial' || role === 'Lecture') {
					actions.push({
						label: t.common.view,
						icon: <VisibilityIcon />,
						onClick: () => router.push(REGLEMENTS_VIEW(params.row.id, company_id)),
						color: 'info' as const,
					});
				}

				// Print action - available for Caissier, Comptable, Commercial
				if (role === 'Caissier' || role === 'Comptable' || role === 'Commercial') {
					actions.push({
						label: t.reglements.printReceipt,
						icon: <PrintIcon />,
						onClick: () => handlePrint(params.row.id),
						color: 'success' as const,
					});
				}

				// Edit and Cancel actions - only for Caissier and if status is Valid
				if (role === 'Caissier' && isValid && canChangeDocumentStatus) {
					actions.push(
						{
							label: t.common.edit,
							icon: <EditIcon />,
							onClick: () => router.push(REGLEMENTS_EDIT(params.row.id, company_id)),
							color: 'primary' as const,
						},
						{
							label: t.common.cancel,
							icon: <CancelIcon />,
							onClick: () => showCancelModalCall(params.row.id),
							color: 'error' as const,
						},
					);
				}

				// Delete action - only for Caissier
				if (role === 'Caissier') {
					actions.push({
						label: t.common.delete,
						icon: <DeleteIcon />,
						onClick: () => showDeleteModalCall(params.row.id),
						color: 'error' as const,
					});
				}

				return <MobileActionsMenu actions={actions} />;
			},
		},
	];

	// Get stats for selected currency
	const currencyStats = data?.stats_by_currency?.[selectedDevise];
	const chiffreAffaireTotal = currencyStats?.chiffre_affaire_total
		? `${formatNumberWithSpaces(currencyStats.chiffre_affaire_total, 2)} ${selectedDevise}`
		: `0,00 ${selectedDevise}`;
	const totalReglements = currencyStats?.total_reglements
		? `${formatNumberWithSpaces(currencyStats.total_reglements, 2)} ${selectedDevise}`
		: `0,00 ${selectedDevise}`;
	const totalImpayes = currencyStats?.total_impayes
		? `${formatNumberWithSpaces(currencyStats.total_impayes, 2)} ${selectedDevise}`
		: `0,00 ${selectedDevise}`;

	return (
		<>
			{/* Stats Cards */}
			<Box sx={{ px: { xs: 1, sm: 2, md: 3 }, mt: { xs: 1, sm: 2, md: 3 } }}>
				<CurrencyToggle
					selectedDevise={selectedDevise}
					onDeviseChange={setSelectedDevise}
					usesForeignCurrency={usesForeignCurrency}
				/>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: '1fr 1fr 1fr' },
						gap: 2,
						mb: 3,
					}}
				>
					<DashboardStatCard
						icon={<AttachMoneyIcon />}
						label={t.reglements.statsCA}
						value={chiffreAffaireTotal}
						color="#1565C0"
						testId="reglements-stats-ca"
					/>
					<DashboardStatCard
						icon={<CheckCircleIcon />}
						label={t.reglements.totalReglements}
						value={totalReglements}
						color="#2E7D32"
						valueColor="success.main"
						testId="reglements-stats-paid"
					/>
					<DashboardStatCard
						icon={<CancelIcon />}
						label={t.reglements.statsImpayes}
						value={totalImpayes}
						color="#D32F2F"
						valueColor="error.main"
						testId="reglements-stats-unpaid"
					/>
				</Box>
				<Divider sx={{ mb: 2 }} />
			</Box>
			{canAddPayment({ role, can_add_payment: selectedCompany?.can_add_payment }) && (
				<Box
					sx={{
						width: '100%',
						display: 'flex',
						justifyContent: 'flex-start',
						gap: 2,
						px: { xs: 1, sm: 2, md: 3 },
						mt: { xs: 1, sm: 2, md: 3 },
						mb: { xs: 1, sm: 2, md: 3 },
					}}
				>
					<Button
						variant="contained"
						onClick={() => router.push(REGLEMENTS_ADD(company_id))}
						sx={{
							whiteSpace: 'nowrap',
							px: { xs: 1.5, sm: 2, md: 3 },
							py: { xs: 0.8, sm: 1, md: 1 },
							fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
						}}
						startIcon={<AddIcon fontSize="small" />}
					>
						{t.reglements.newReglement}
					</Button>
					{role === 'Caissier' && selectedIds.length > 0 && (
						<Button
							variant="outlined"
							color="error"
							onClick={() => setShowBulkDeleteModal(true)}
							startIcon={<DeleteIcon fontSize="small" />}
							sx={{
								whiteSpace: 'nowrap',
								px: { xs: 1.5, sm: 2, md: 3 },
								py: { xs: 0.8, sm: 1, md: 1 },
								fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
							}}
						>
							{t.reglements.bulkDeleteBtn(selectedIds.length)}
						</Button>
					)}
				</Box>
			)}
			<ChipSelectFilterBar filters={chipFilters} onFilterChange={setChipFilterParams} />
			<PaginatedDataGrid
				data={data}
				isLoading={isLoading}
				columns={columns}
				paginationModel={paginationModel}
				setPaginationModel={setPaginationModel}
				sorting={sorting}
				searchTerm={searchTerm}
				setSearchTerm={setSearchTerm}
				filterModel={filterModel}
				onFilterModelChange={setFilterModel}
				onCustomFilterParamsChange={setCustomFilterParams}
				toolbar={{ quickFilter: true, debounceMs: 500 }}
				checkboxSelection={role === 'Caissier'}
				onSelectionChange={handleSelectionChange}
				selectedIds={selectedIds}
			/>
			{showDeleteModal && (
				<ActionModals
					title={t.reglements.deleteModalTitle}
					titleIcon={<DeleteIcon />}
					titleIconColor="#D32F2F"
					body={t.reglements.deleteModalBody}
					actions={deleteModalActions}
				/>
			)}
			{showCancelModal && (
				<ActionModals
					title={t.reglements.cancelModalTitle}
					titleIcon={<CancelIcon />}
					titleIconColor="#D32F2F"
					body={t.reglements.cancelModalBody}
					actions={cancelModalActions}
				/>
			)}
			{showBulkDeleteModal && (
				<ActionModals
					title={t.reglements.bulkDeleteModalTitle(selectedIds.length)}
					body={t.reglements.bulkDeleteModalBody(selectedIds.length)}
					actions={bulkDeleteModalActions}
					titleIcon={<DeleteIcon />}
					titleIconColor="#D32F2F"
				/>
			)}
			{showLanguageModal && (
				<PdfLanguageModal onSelectLanguage={handleLanguageSelect} onClose={handleLanguageModalClose} />
			)}
		</>
	);
};

const ReglementListClient: FC<SessionProps> = ({ session }) => {
	const { t } = useLanguage();
	return (
		<CompanyDocumentsWrapperList session={session} title={t.reglements.listTitle}>
			{({ company_id, role }) => <FormikContent session={session} company_id={company_id} role={role} />}
		</CompanyDocumentsWrapperList>
	);
};

export default ReglementListClient;
