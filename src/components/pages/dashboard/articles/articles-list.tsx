'use client';

import {
	runWithCleanup,
	runWithErrorHandler,
	extractApiErrorMessage,
	formatDate,
	formatNumberWithSpaces,
	calculateNectarPrixTTC,
	isNectarRaisonSociale,
} from '@/utils/helpers';
import { type ChangeEvent, type FC, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, Chip, CircularProgress, IconButton, Typography } from '@mui/material';
import {
	Add as AddIcon,
	Archive as ArchiveIcon,
	Close as CloseIcon,
	Delete as DeleteIcon,
	Edit as EditIcon,
	Email as EmailIcon,
	FileUpload as FileUploadIcon,
	Inventory2 as Inventory2Icon,
	Unarchive as UnarchiveIcon,
	Visibility as VisibilityIcon,
	Warning as WarningIcon,
} from '@mui/icons-material';
import { GridColDef, GridFilterModel, GridLogicOperator, GridRenderCellParams } from '@mui/x-data-grid';
import { useInitAccessToken } from '@/contexts/InitContext';
import {
	useBulkArchiveArticlesMutation,
	useBulkDeleteArticlesMutation,
	useDeleteArticleMutation,
	useGetArticlesListQuery,
	useImportArticlesMutation,
	useLazyGetArticlesListQuery,
	usePatchArchiveMutation,
	useSendCSVExampleEmailMutation,
} from '@/store/services/article';
import { ARTICLES_ADD, ARTICLES_EDIT, ARTICLES_VIEW } from '@/utils/routes';
import DarkTooltip from '@/components/htmlElements/tooltip/darkTooltip/darkTooltip';
import type { PaginationResponseType } from '@/types/_initTypes';
import PaginatedDataGrid from '@/components/shared/paginatedDataGrid/paginatedDataGrid';
import { useDataGridPagination } from '@/components/shared/paginatedDataGrid/useDataGridPagination';
import ActionModals from '@/components/htmlElements/modals/actionModal/actionModals';
import type { ArticleClass } from '@/models/classes';

import { useLanguage, useToast } from '@/utils/hooks';
import Image from 'next/image';
import { createDropdownFilterOperators } from '@/components/shared/dropdownFilter/dropdownFilter';
import { createDateRangeFilterOperator } from '@/components/shared/dateRangeFilter/dateRangeFilterOperator';
import { createNumericFilterOperators } from '@/components/shared/numericFilter/numericFilterOperator';
import CompanyDocumentsWrapperList from '@/components/pages/dashboard/shared/company-documents-list/companyDocumentsWrapperList';
import { useGetCompanyQuery } from '@/store/services/company';
import {
	useGetCategorieListQuery,
	useGetEmplacementListQuery,
	useGetMarqueListQuery,
	useGetUniteListQuery,
} from '@/store/services/parameter';
import MobileActionsMenu from '@/components/shared/mobileActionsMenu/mobileActionsMenu';
import type { ChipFilterConfig } from '@/types/uiTypes';
import ChipSelectFilterBar from '@/components/shared/chipSelectFilter/chipSelectFilterBar';

import type {
	ArticlesListFormikContentProps as FormikContentProps,
	ArticlesListProps as Props,
} from '@/types/articleTypes';

const FormikContent: FC<FormikContentProps> = (props: FormikContentProps) => {
	const { session, company_id, archived, role } = props;
	const { onSuccess, onError } = useToast();
	const { t } = useLanguage();
	const router = useRouter();

	const typeFilterOptions = [
		{ value: 'Produit', label: t.articles.typeProduit, color: 'default' as const },
		{ value: 'Service', label: t.articles.typeService, color: 'default' as const },
	];
	const token = useInitAccessToken(session);
	const { data: companyData } = useGetCompanyQuery({ id: company_id }, { skip: !token });
	const usesForeignCurrency = companyData?.uses_foreign_currency === true;
	const isNectarCompany = isNectarRaisonSociale(companyData?.raison_sociale);

	const [paginationModel, setPaginationModel, sorting] = useDataGridPagination(10, { company_id });
	const [searchTerm, setSearchTerm] = useState<string>('');
	const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [], logicOperator: GridLogicOperator.And });
	const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
	const [selectedId, setSelectedId] = useState<number | null>(null);

	const [showArchiveModal, setShowArchiveModal] = useState<boolean>(false);
	const [archiveTarget, setArchiveTarget] = useState<number | null>(null);
	const [importErrors, setImportErrors] = useState<{ row: number; message: string }[]>([]);
	const [customFilterParams, setCustomFilterParams] = useState<Record<string, string>>({});
	const [chipFilterParams, setChipFilterParams] = useState<Record<string, string>>({});

	// Bulk selection state
	const [selectedIds, setSelectedIds] = useState<number[]>([]);
	const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);
	const [showBulkArchiveModal, setShowBulkArchiveModal] = useState<boolean>(false);
	const [bulkArchiveAction, setBulkArchiveAction] = useState<'archive' | 'unarchive'>('archive');
	// Select-all-matching state
	const [isAllMatchingSelected, setIsAllMatchingSelected] = useState<boolean>(false);

	const { data: categories } = useGetCategorieListQuery({ company_id }, { skip: !token });
	const { data: emplacements } = useGetEmplacementListQuery({ company_id }, { skip: !token });
	const { data: unites } = useGetUniteListQuery({ company_id }, { skip: !token });
	const { data: marques } = useGetMarqueListQuery({ company_id }, { skip: !token });

	const chipFilters: ChipFilterConfig[] = [
		{ key: 'categorie', label: t.articles.filterCategorie, paramName: 'categorie_ids', options: categories ?? [] },
		{
			key: 'emplacement',
			label: t.articles.filterEmplacement,
			paramName: 'emplacement_ids',
			options: emplacements ?? [],
		},
		{ key: 'unite', label: t.articles.filterUnite, paramName: 'unite_ids', options: unites ?? [] },
		{ key: 'marque', label: t.articles.filterMarque, paramName: 'marque_ids', options: marques ?? [] },
	];

	const mergedFilterParams = { ...chipFilterParams, ...customFilterParams };

	useEffect(() => {
		setImportErrors([]);
	}, [company_id]);

	// Call query hook at component level
	const {
		data: rawData,
		isLoading,
		refetch,
	} = useGetArticlesListQuery(
		{
			company_id,
			with_pagination: true,
			page: paginationModel.page + 1,
			pageSize: paginationModel.pageSize,
			ordering: sorting.ordering,
			search: searchTerm,
			archived,
			...mergedFilterParams,
		},
		{ skip: !token },
	);

	const data = rawData as PaginationResponseType<ArticleClass> | undefined;

	const [deleteRecord] = useDeleteArticleMutation();
	const [patchArchive] = usePatchArchiveMutation();
	const [importArticles, { isLoading: isImporting }] = useImportArticlesMutation();
	const [sendCSVExampleEmail, { isLoading: isSendingEmail }] = useSendCSVExampleEmailMutation();
	const [bulkDeleteArticles] = useBulkDeleteArticlesMutation();
	const [bulkArchiveArticles] = useBulkArchiveArticlesMutation();
	const [fetchAllArticleIds, { isLoading: isLoadingAllIds }] = useLazyGetArticlesListQuery();
	const fileInputRef = useRef<HTMLInputElement>(null);

	const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setImportErrors([]);
		await runWithCleanup(
			async () => {
				try {
					const result = await importArticles({ file, company_id }).unwrap();
					if (result.created > 0) {
						onSuccess(t.articles.importSuccess(result.created));
						refetch();
					}
					if (result.errors.length > 0) {
						setImportErrors(result.errors);
					}
				} catch (error) {
					const rows = (error as { data?: { details?: { errors?: unknown } } })?.data?.details?.errors;
					if (
						Array.isArray(rows) &&
						rows.length &&
						rows.every((row) => Number.isInteger(row?.row) && typeof row?.message === 'string')
					) {
						setImportErrors(rows);
					}
					onError(t.articles.importError);
				}
			},
			() => {
				e.target.value = '';
			},
		);
	};

	const handleSendCSVEmail = async () => {
		try {
			await sendCSVExampleEmail({ company_id }).unwrap();
			onSuccess(t.articles.emailSuccess);
		} catch {
			onError(t.articles.emailError);
		}
	};

	const deleteHandler = async () => {
		await runWithCleanup(
			async () => {
				try {
					await deleteRecord({ id: selectedId! }).unwrap();
					onSuccess(t.articles.deleteSuccess);
					refetch();
				} catch (err) {
					onError(extractApiErrorMessage(err, t.articles.deleteError));
				}
			},
			() => {
				setShowDeleteModal(false);
				// Remove only the deleted item from selection (preserve remaining bulk selection)
				// Do NOT clear isAllMatchingSelected — user stays in 'all matching' mode minus this one item
				setSelectedIds((prev) => prev.filter((id) => id !== selectedId));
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

	const archiveHandler = async () => {
		if (!archiveTarget) return;
		await runWithCleanup(
			async () => {
				try {
					await patchArchive({
						id: archiveTarget,
						data: { archived: !archived },
					}).unwrap();
					if (archived) {
						onSuccess(t.articles.unarchiveSuccess);
					} else {
						onSuccess(t.articles.archiveSuccess);
					}
					refetch();
				} catch {
					if (archived) {
						onError(t.articles.unarchiveError);
					} else {
						onError(t.articles.archiveError);
					}
				}
			},
			() => {
				setShowArchiveModal(false);
				setArchiveTarget(null);
				// Remove only the archived item from selection (preserve remaining bulk selection)
				// Do NOT clear isAllMatchingSelected — user stays in 'all matching' mode minus this one item
				setSelectedIds((prev) => prev.filter((id) => id !== archiveTarget));
			},
		);
	};

	const archiveModalActions = [
		{
			text: t.common.cancel,
			active: false,
			onClick: () => {
				setShowArchiveModal(false);
				setArchiveTarget(null);
			},
			icon: <CloseIcon />,
			color: '#6B6B6B',
		},
		{
			text: archived ? t.common.unarchive : t.common.archive,
			active: true,
			onClick: archiveHandler,
			icon: <ArchiveIcon />,
			color: '#ED6C02',
		},
	];

	const showArchiveModalCall = (id: number) => {
		setArchiveTarget(id);
		setShowArchiveModal(true);
	};

	const handleSelectionChange = (ids: number[]) => {
		setSelectedIds(ids);
		setIsAllMatchingSelected(false);
	};

	const handleSelectAllMatching = async () => {
		try {
			const result = await fetchAllArticleIds({
				company_id,
				with_pagination: false,
				archived,
				...mergedFilterParams,
			}).unwrap();
			const allIds = (result as Partial<ArticleClass>[]).map((a) => a.id!).filter(Boolean);
			setSelectedIds(allIds);
			setIsAllMatchingSelected(true);
		} catch {
			onError(t.shared.selectionError);
		}
	};

	const handleClearAllMatching = () => {
		setIsAllMatchingSelected(false);
		setSelectedIds([]);
	};

	const bulkDeleteHandler = async () => {
		await runWithCleanup(
			async () => {
				try {
					await bulkDeleteArticles({ ids: selectedIds }).unwrap();
					onSuccess(t.articles.bulkDeleteSuccess(selectedIds.length));
				} catch (err) {
					onError(extractApiErrorMessage(err, t.articles.bulkDeleteError));
				}
			},
			() => {
				setSelectedIds([]);
				setIsAllMatchingSelected(false);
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
			text: t.articles.bulkDeleteBtn(selectedIds.length),
			active: true,
			onClick: bulkDeleteHandler,
			icon: <DeleteIcon />,
			color: '#D32F2F',
		},
	];

	const bulkArchiveHandler = async () => {
		const archiving = bulkArchiveAction === 'archive';
		await runWithCleanup(
			async () => {
				await runWithErrorHandler(
					async () => {
						await bulkArchiveArticles({ ids: selectedIds, archived: archiving }).unwrap();
						onSuccess(
							archiving
								? t.articles.bulkArchiveSuccess(selectedIds.length)
								: t.articles.bulkUnarchiveSuccess(selectedIds.length),
						);
					},
					() => {
						onError(archiving ? t.articles.bulkArchiveError : t.articles.bulkUnarchiveError);
					},
				);
			},
			() => {
				setSelectedIds([]);
				setIsAllMatchingSelected(false);
				setShowBulkArchiveModal(false);
				refetch();
			},
		);
	};

	const bulkArchiveModalActions = [
		{
			text: t.common.cancel,
			active: false,
			onClick: () => setShowBulkArchiveModal(false),
			icon: <CloseIcon />,
			color: '#6B6B6B',
		},
		{
			text:
				bulkArchiveAction === 'archive'
					? t.articles.bulkArchiveBtn(selectedIds.length)
					: t.articles.bulkUnarchiveBtn(selectedIds.length),
			active: true,
			onClick: bulkArchiveHandler,
			icon: bulkArchiveAction === 'archive' ? <ArchiveIcon /> : <UnarchiveIcon />,
			color: '#ED6C02',
		},
	];

	const columns: GridColDef[] = [
		{
			field: 'photo',
			headerName: t.articles.colPhoto,
			flex: 0.5,
			minWidth: 70,
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
				const src = params.value as string | undefined | null;
				return (
					<DarkTooltip
						title={
							src ? (
								<Box sx={{ width: 260, height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
									<Image
										src={src}
										alt={params.row.reference}
										width={260}
										height={260}
										style={{ objectFit: 'contain', display: 'block' }}
									/>
								</Box>
							) : (
								''
							)
						}
						placement="right"
						arrow
						enterDelay={100}
						leaveDelay={200}
						slotProps={{ tooltip: { sx: { pointerEvents: 'auto' } } }}
					>
						{src ? (
							<Box
								component="img"
								src={src}
								alt={params.row.reference}
								sx={{ width: 40, height: 40, borderRadius: 1, objectFit: 'cover' }}
							/>
						) : (
							<Box
								sx={{
									width: 40,
									height: 40,
									borderRadius: 1,
									backgroundColor: 'var(--app-hover, #E0E0E0)',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<Inventory2Icon sx={{ fontSize: 20, color: '#9E9E9E' }} />
							</Box>
						)}
					</DarkTooltip>
				);
			},
			sortable: false,
			filterable: false,
		},
		{
			field: 'reference',
			headerName: t.articles.colReference,
			flex: 1,
			minWidth: 100,
			renderCell: (params: GridRenderCellParams<ArticleClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'type_article',
			valueFormatter: (value: string) => value === 'Produit' ? t.articles.typeProduit : value === 'Service' ? t.articles.typeService : value,
			headerName: t.articles.colType,
			flex: 0.9,
			minWidth: 90,
			filterOperators: createDropdownFilterOperators(typeFilterOptions, t.articles.allTypes, true, t.filterPanel.is),
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
				const label =
					params.value === 'Produit'
						? t.articles.typeProduit
						: params.value === 'Service'
							? t.articles.typeService
							: params.value;
				return (
					<DarkTooltip title={label}>
						<Chip label={label} size="small" variant="outlined" />
					</DarkTooltip>
				);
			},
		},
		{
			field: 'designation',
			headerName: t.articles.colDesignation,
			flex: 2,
			minWidth: 150,
			renderCell: (params: GridRenderCellParams<ArticleClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		...(companyData?.stock_management_enabled
			? [
					{
						field: 'available_quantity',
						valueFormatter: (_value: unknown, row: ArticleClass) => row.type_article === 'Service' ? '—' : formatNumberWithSpaces(row.available_quantity, 3),
						headerName: 'Stock disponible',
						flex: 1,
						minWidth: 125,
						type: 'number' as const,
						renderCell: (params: GridRenderCellParams<ArticleClass>) => (
							<Chip
								size="small"
								label={params.row.type_article === 'Service' ? '—' : formatNumberWithSpaces(params.value, 3)}
								color={
									params.row.stock_state === 'minimum' || params.row.stock_state === 'a_approvisionner'
										? 'warning'
										: 'success'
								}
								variant="outlined"
							/>
						),
					},
				]
			: []),
		{
			field: 'prix_achat',
			valueFormatter: (_value: unknown, row: ArticleClass) => formatNumberWithSpaces(row.prix_achat, 2) + ' ' + (usesForeignCurrency ? row.devise_prix_achat : 'MAD'),
			headerName: t.articles.colPrixAchat,
			flex: 1,
			minWidth: 100,
			filterOperators: createNumericFilterOperators(),
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
				const formattedValue = formatNumberWithSpaces(params.value, 2);
				const devise = usesForeignCurrency ? params.row.devise_prix_achat : 'MAD';
				return (
					<DarkTooltip title={`${formattedValue} ${devise}`}>
						<Typography
							variant="body2"
							noWrap
							color="primary"
							sx={{
								fontWeight: 600,
							}}
						>
							{formattedValue} {devise}
						</Typography>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'prix_vente',
			valueFormatter: (_value: unknown, row: ArticleClass) => formatNumberWithSpaces(row.prix_vente, 2) + ' ' + (usesForeignCurrency ? row.devise_prix_vente : 'MAD'),
			headerName: isNectarCompany ? t.articles.colPrixHT : t.articles.colPrixVente,
			flex: 1,
			minWidth: 100,
			filterOperators: createNumericFilterOperators(),
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
				const formattedValue = formatNumberWithSpaces(params.value, 2);
				const devise = usesForeignCurrency ? params.row.devise_prix_vente : 'MAD';
				return (
					<DarkTooltip title={`${formattedValue} ${devise}`}>
						<Typography
							variant="body2"
							noWrap
							color="primary"
							sx={{
								fontWeight: 600,
							}}
						>
							{formattedValue} {devise}
						</Typography>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'prix_ttc',
			valueFormatter: (_value: unknown, row: ArticleClass) => formatNumberWithSpaces(calculateNectarPrixTTC(row.prix_vente, row.tva), 2) + ' ' + (usesForeignCurrency ? row.devise_prix_vente : 'MAD'),
			headerName: t.articles.colPrixTTC,
			flex: 1,
			minWidth: 110,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
				const value = calculateNectarPrixTTC(params.row.prix_vente, params.row.tva);
				const formattedValue = formatNumberWithSpaces(value, 2);
				const devise = usesForeignCurrency ? params.row.devise_prix_vente : 'MAD';
				return (
					<DarkTooltip title={`${formattedValue} ${devise}`}>
						<Typography
							variant="body2"
							noWrap
							color="primary"
							sx={{
								fontWeight: 600,
							}}
						>
							{formattedValue} {devise}
						</Typography>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'date_created',
			valueFormatter: (value: string | null) => formatDate(value),
			headerName: t.common.dateCreation,
			flex: 1.4,
			minWidth: 140,
			filterOperators: createDateRangeFilterOperator(t.filterPanel.between),
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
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
			field: 'actions',
			headerName: t.common.actions,
			flex: 1.5,
			minWidth: 150,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams<ArticleClass>) => {
				const actions = [];

				// View action - available for all roles
				if (role === 'Caissier' || role === 'Lecture' || role === 'Comptable' || role === 'Commercial') {
					actions.push({
						label: t.common.view,
						icon: <VisibilityIcon />,
						onClick: () => router.push(ARTICLES_VIEW(params.row.id, company_id)),
						color: 'info' as const,
					});
				}

				// Edit, Delete, Archive actions - only for Caissier and Commercial
				if (role === 'Caissier' || role === 'Commercial') {
					actions.push(
						{
							label: t.common.edit,
							icon: <EditIcon />,
							onClick: () => router.push(ARTICLES_EDIT(params.row.id, company_id)),
							color: 'primary' as const,
						},
						{
							label: t.common.delete,
							icon: <DeleteIcon />,
							onClick: () => showDeleteModalCall(params.row.id),
							color: 'error' as const,
						},
						{
							label: archived ? t.common.unarchive : t.common.archive,
							icon: archived ? <UnarchiveIcon /> : <ArchiveIcon />,
							onClick: () => showArchiveModalCall(params.row.id),
							color: 'warning' as const,
						},
					);
				}

				return <MobileActionsMenu actions={actions} />;
			},
		},
	].filter((column) => {
		if (!isNectarCompany) return column.field !== 'prix_ttc';
		return column.field !== 'prix_achat';
	});

	return (
		<>
			{importErrors.length > 0 && (
				<Alert
					severity="error"
					icon={<WarningIcon />}
					sx={{ px: { xs: 1, sm: 2, md: 3 }, mt: { xs: 1, sm: 2, md: 3 } }}
				>
					<Typography
						variant="subtitle2"
						sx={{
							fontWeight: 600,
						}}
					>
						{t.articles.importErrorsTitle}
					</Typography>
					<ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
						{importErrors.map((err) => (
							<li key={err.row}>
								<Typography variant="body2">
									Ligne {err.row} : {err.message}
								</Typography>
							</li>
						))}
					</ul>
				</Alert>
			)}
			{(role === 'Caissier' || role === 'Commercial') && (!archived || selectedIds.length > 0) && (
				<Box
					sx={{
						width: '100%',
						display: 'flex',
						flexWrap: 'wrap',
						gap: 1,
						justifyContent: 'flex-start',
						px: { xs: 1, sm: 2, md: 3 },
						mt: { xs: 1, sm: 2, md: 3 },
						mb: { xs: 1, sm: 2, md: 3 },
					}}
				>
					{!archived && (
						<Button
							variant="contained"
							onClick={() => router.push(ARTICLES_ADD(company_id))}
							sx={{
								whiteSpace: 'nowrap',
								px: { xs: 1.5, sm: 2, md: 3 },
								py: { xs: 0.8, sm: 1, md: 1 },
								fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
							}}
							startIcon={<AddIcon fontSize="small" />}
						>
							{t.articles.newArticle}
						</Button>
					)}
					{selectedIds.length > 0 && role === 'Caissier' && (
						<Button
							variant="outlined"
							color="error"
							onClick={() => setShowBulkDeleteModal(true)}
							sx={{
								whiteSpace: 'nowrap',
								px: { xs: 1.5, sm: 2, md: 3 },
								py: { xs: 0.8, sm: 1, md: 1 },
								fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
							}}
							startIcon={<DeleteIcon fontSize="small" />}
						>
							Supprimer ({selectedIds.length})
						</Button>
					)}
					{selectedIds.length > 0 && (
						<Button
							variant="outlined"
							color="warning"
							onClick={() => {
								setBulkArchiveAction(archived ? 'unarchive' : 'archive');
								setShowBulkArchiveModal(true);
							}}
							sx={{
								whiteSpace: 'nowrap',
								px: { xs: 1.5, sm: 2, md: 3 },
								py: { xs: 0.8, sm: 1, md: 1 },
								fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
							}}
							startIcon={archived ? <UnarchiveIcon fontSize="small" /> : <ArchiveIcon fontSize="small" />}
						>
							{archived
								? t.articles.bulkUnarchiveBtn(selectedIds.length)
								: t.articles.bulkArchiveBtn(selectedIds.length)}
						</Button>
					)}
				</Box>
			)}
			<input
				ref={fileInputRef}
				type="file"
				accept=".csv,.xls,.xlsx"
				style={{ display: 'none' }}
				onChange={handleFileChange}
			/>
			<ChipSelectFilterBar filters={chipFilters} onFilterChange={setChipFilterParams} columns={2} />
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
				checkboxSelection={role === 'Caissier' || role === 'Commercial'}
				onSelectionChange={handleSelectionChange}
				selectedIds={selectedIds}
				totalMatchingCount={data?.count}
				onSelectAllMatchingClick={handleSelectAllMatching}
				selectAllMatchingLoading={isLoadingAllIds}
				isAllMatchingSelected={isAllMatchingSelected}
				onClearAllMatchingSelected={handleClearAllMatching}
				toolbarActions={
					!archived && (role === 'Caissier' || role === 'Commercial') ? (
						<>
							<DarkTooltip title={t.articles.emailTooltip}>
								<IconButton disabled={isSendingEmail} size="small" color="default" onClick={handleSendCSVEmail}>
									{isSendingEmail ? <CircularProgress size={20} /> : <EmailIcon />}
								</IconButton>
							</DarkTooltip>
							<DarkTooltip title={t.articles.importTooltip}>
								<IconButton
									disabled={isImporting}
									size="small"
									color="default"
									onClick={() => fileInputRef.current?.click()}
								>
									{isImporting ? <CircularProgress size={20} /> : <FileUploadIcon />}
								</IconButton>
							</DarkTooltip>
						</>
					) : undefined
				}
			/>
			{showDeleteModal && (
				<ActionModals
					title={t.articles.deleteModalTitle}
					titleIcon={<DeleteIcon />}
					titleIconColor="#D32F2F"
					body={t.articles.deleteModalBody}
					actions={deleteModalActions}
				/>
			)}
			{showArchiveModal && (
				<ActionModals
					title={archived ? t.articles.unarchiveModalTitle : t.articles.archiveModalTitle}
					titleIcon={<ArchiveIcon />}
					titleIconColor="#ED6C02"
					body={archived ? t.articles.unarchiveModalBody : t.articles.archiveModalBody}
					actions={archiveModalActions}
				/>
			)}
			{showBulkDeleteModal && (
				<ActionModals
					title={t.articles.bulkDeleteModalTitle(selectedIds.length)}
					titleIcon={<DeleteIcon />}
					titleIconColor="#D32F2F"
					body={t.articles.bulkDeleteModalBody(selectedIds.length)}
					actions={bulkDeleteModalActions}
				/>
			)}
			{showBulkArchiveModal && (
				<ActionModals
					title={
						bulkArchiveAction === 'archive'
							? t.articles.bulkArchiveModalTitle(selectedIds.length)
							: t.articles.bulkUnarchiveModalTitle(selectedIds.length)
					}
					titleIcon={bulkArchiveAction === 'archive' ? <ArchiveIcon /> : <UnarchiveIcon />}
					titleIconColor="#ED6C02"
					body={
						bulkArchiveAction === 'archive'
							? t.articles.bulkArchiveModalBody(selectedIds.length)
							: t.articles.bulkUnarchiveModalBody(selectedIds.length)
					}
					actions={bulkArchiveModalActions}
				/>
			)}
		</>
	);
};

const ArticlesListClient: FC<Props> = ({ session, archived }) => {
	const { t } = useLanguage();
	return (
		<CompanyDocumentsWrapperList session={session} title={archived ? t.articles.archivedTitle : t.articles.listTitle}>
			{({ company_id, role }) => (
				<FormikContent archived={archived} session={session} company_id={company_id} role={role} />
			)}
		</CompanyDocumentsWrapperList>
	);
};

export default ArticlesListClient;
