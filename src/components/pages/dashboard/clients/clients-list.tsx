'use client';

import {
	runWithCleanup,
	runWithErrorHandler,
	extractApiErrorMessage,
	formatDate,
	isNectarRaisonSociale,
} from '@/utils/helpers';
import { type FC, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Button, Chip, Typography } from '@mui/material';
import {
	Add as AddIcon,
	Archive as ArchiveIcon,
	Close as CloseIcon,
	Delete as DeleteIcon,
	Edit as EditIcon,
	Unarchive as UnarchiveIcon,
	Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { GridColDef, GridFilterModel, GridLogicOperator, GridRenderCellParams } from '@mui/x-data-grid';
import { useInitAccessToken } from '@/contexts/InitContext';
import {
	useBulkArchiveClientsMutation,
	useBulkDeleteClientsMutation,
	useDeleteClientMutation,
	useGetClientsListQuery,
	useLazyGetClientsListQuery,
	usePatchArchiveMutation,
} from '@/store/services/client';
import { CLIENTS_ADD, CLIENTS_EDIT, CLIENTS_VIEW } from '@/utils/routes';
import DarkTooltip from '@/components/htmlElements/tooltip/darkTooltip/darkTooltip';
import type { PaginationResponseType } from '@/types/_initTypes';
import PaginatedDataGrid from '@/components/shared/paginatedDataGrid/paginatedDataGrid';
import { useDataGridPagination } from '@/components/shared/paginatedDataGrid/useDataGridPagination';
import ActionModals from '@/components/htmlElements/modals/actionModal/actionModals';
import type { ClientClass } from '@/models/classes';

import { useLanguage, useToast } from '@/utils/hooks';
import { createDropdownFilterOperators } from '@/components/shared/dropdownFilter/dropdownFilter';
import { createDateRangeFilterOperator } from '@/components/shared/dateRangeFilter/dateRangeFilterOperator';
import CompanyDocumentsWrapperList from '@/components/pages/dashboard/shared/company-documents-list/companyDocumentsWrapperList';
import MobileActionsMenu from '@/components/shared/mobileActionsMenu/mobileActionsMenu';
import { useGetCitiesListQuery } from '@/store/services/parameter';
import type { ChipFilterConfig } from '@/types/uiTypes';
import ChipSelectFilterBar from '@/components/shared/chipSelectFilter/chipSelectFilterBar';

import type {
	ClientsListFormikContentProps as FormikContentProps,
	ClientsListProps as Props,
} from '@/types/clientTypes';

const FormikContent: FC<FormikContentProps> = (props: FormikContentProps) => {
	const { session, company_id, company_raison_sociale, archived, role } = props;
	const { onSuccess, onError } = useToast();
	const { t } = useLanguage();
	const router = useRouter();
	const isNectarCompany = isNectarRaisonSociale(company_raison_sociale);

	const typeFilterOptions = [
		{ value: 'Personne physique', label: t.clients.typePersonnePhysique, color: 'default' as const },
		{ value: 'Personne morale', label: t.clients.typePersonneMorale, color: 'default' as const },
		...(isNectarCompany
			? [{ value: 'Client Divers', label: t.clients.typeClientDivers, color: 'default' as const }]
			: []),
	];
	const token = useInitAccessToken(session);

	const [paginationModel, setPaginationModel, sorting] = useDataGridPagination(10, { company_id });
	const [searchTerm, setSearchTerm] = useState<string>('');
	const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [], logicOperator: GridLogicOperator.And });
	const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
	const [selectedId, setSelectedId] = useState<number | null>(null);

	const [showArchiveModal, setShowArchiveModal] = useState<boolean>(false);
	const [archiveTarget, setArchiveTarget] = useState<number | null>(null);
	const [customFilterParams, setCustomFilterParams] = useState<Record<string, string>>({});
	const [chipFilterParams, setChipFilterParams] = useState<Record<string, string>>({});

	// Bulk selection state
	const [selectedIds, setSelectedIds] = useState<number[]>([]);
	const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);
	const [showBulkArchiveModal, setShowBulkArchiveModal] = useState<boolean>(false);
	const [bulkArchiveAction, setBulkArchiveAction] = useState<'archive' | 'unarchive'>('archive');
	// Select-all-matching state
	const [isAllMatchingSelected, setIsAllMatchingSelected] = useState<boolean>(false);

	const { data: cities } = useGetCitiesListQuery({ company_id }, { skip: !token });

	const chipFilters: ChipFilterConfig[] = [
		{ key: 'ville', label: t.clients.filterVille, paramName: 'ville_ids', options: cities ?? [] },
	];

	const mergedFilterParams = { ...chipFilterParams, ...customFilterParams };

	// Call query hook at component level
	const {
		data: rawData,
		isLoading,
		refetch,
	} = useGetClientsListQuery(
		{
			company_id,
			with_pagination: true,
			page: paginationModel.page + 1,
			pageSize: paginationModel.pageSize,
			ordering: sorting.ordering,
			search: searchTerm,
			archived: archived,
			...mergedFilterParams,
		},
		{ skip: !token },
	);
	const data = rawData as PaginationResponseType<ClientClass> | undefined;

	const [deleteRecord] = useDeleteClientMutation();
	const [patchArchive] = usePatchArchiveMutation();
	const [bulkDeleteClients] = useBulkDeleteClientsMutation();
	const [bulkArchiveClients] = useBulkArchiveClientsMutation();
	const [fetchAllClientIds, { isLoading: isLoadingAllIds }] = useLazyGetClientsListQuery();

	const deleteHandler = async () => {
		await runWithCleanup(
			async () => {
				try {
					await deleteRecord({ id: selectedId! }).unwrap();
					onSuccess(t.clients.deleteSuccess);
					refetch();
				} catch (err) {
					onError(extractApiErrorMessage(err, t.clients.deleteError));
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
						onSuccess(t.clients.unarchiveSuccess);
					} else {
						onSuccess(t.clients.archiveSuccess);
					}
					refetch();
				} catch {
					if (archived) {
						onError(t.clients.unarchiveError);
					} else {
						onError(t.clients.archiveError);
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
			const result = await fetchAllClientIds({
				company_id,
				with_pagination: false,
				archived,
				...mergedFilterParams,
			}).unwrap();
			const allIds = (result as Partial<ClientClass>[]).map((c) => c.id!).filter(Boolean);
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
					await bulkDeleteClients({ ids: selectedIds }).unwrap();
					onSuccess(t.clients.bulkDeleteSuccess(selectedIds.length));
				} catch (err) {
					onError(extractApiErrorMessage(err, t.clients.bulkDeleteError));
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
			text: t.clients.bulkDeleteBtn(selectedIds.length),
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
						await bulkArchiveClients({ ids: selectedIds, archived: archiving }).unwrap();
						onSuccess(
							bulkArchiveAction === 'archive'
								? t.clients.bulkArchiveSuccess(selectedIds.length)
								: t.clients.bulkUnarchiveSuccess(selectedIds.length),
						);
					},
					() => {
						onError(bulkArchiveAction === 'archive' ? t.clients.bulkArchiveError : t.clients.bulkUnarchiveError);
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
					? t.clients.bulkArchiveBtn(selectedIds.length)
					: t.clients.bulkUnarchiveBtn(selectedIds.length),
			active: true,
			onClick: bulkArchiveHandler,
			icon: bulkArchiveAction === 'archive' ? <ArchiveIcon /> : <UnarchiveIcon />,
			color: '#ED6C02',
		},
	];

	const villeFilterOptions = (() => {
		if (!data?.results) return [];

		const objectMap = new Map<number, string>();
		data.results.forEach((client) => {
			if (client.ville && client.ville_name) {
				objectMap.set(client.ville, client.ville_name);
			}
		});

		return Array.from(objectMap.entries()).map(([, name]) => ({
			value: name,
			label: name,
		}));
	})();

	const columns: GridColDef[] = [
		{
			field: 'code_client',
			headerName: t.clients.colCodeClient,
			flex: 0.8,
			minWidth: 100,
			renderCell: (params: GridRenderCellParams<ClientClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'client_type',
			valueFormatter: (value: string) => value === 'Personne physique' ? t.clients.typePersonnePhysique : value === 'Personne morale' ? t.clients.typePersonneMorale : value === 'Client Divers' ? t.clients.typeClientDivers : value,
			headerName: t.clients.colType,
			flex: 1.2,
			minWidth: 120,
			filterOperators: createDropdownFilterOperators(typeFilterOptions, t.clients.allTypes, true, t.filterPanel.is),
			renderCell: (params: GridRenderCellParams<ClientClass>) => {
				const label =
					params.value === 'Personne physique'
						? t.clients.typePersonnePhysique
						: params.value === 'Personne morale'
							? t.clients.typePersonneMorale
							: params.value === 'Client Divers'
								? t.clients.typeClientDivers
								: (params.value as string);
				return (
					<DarkTooltip title={label}>
						<Chip label={label} size="small" variant="outlined" />
					</DarkTooltip>
				);
			},
		},
		{
			field: 'raison_sociale',
			headerName: t.clients.colRaisonSociale,
			flex: 1.3,
			minWidth: 130,
			renderCell: (params: GridRenderCellParams<ClientClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'nom',
			headerName: t.clients.colNom,
			flex: 1.2,
			minWidth: 120,
			renderCell: (params: GridRenderCellParams<ClientClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'prenom',
			headerName: t.clients.colPrenom,
			flex: 1.2,
			minWidth: 120,
			renderCell: (params: GridRenderCellParams<ClientClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'ville_name',
			headerName: t.clients.colVille,
			flex: 1,
			minWidth: 100,
			filterOperators: createDropdownFilterOperators(
				villeFilterOptions,
				t.clients.allVilles,
				undefined,
				t.filterPanel.is,
			),
			renderCell: (params: GridRenderCellParams<ClientClass>) => (
				<DarkTooltip title={params.value}>
					<Typography variant="body2" noWrap>
						{params.value}
					</Typography>
				</DarkTooltip>
			),
		},
		{
			field: 'date_created',
			valueFormatter: (value: string | null) => formatDate(value),
			headerName: t.common.dateCreation,
			flex: 1.4,
			minWidth: 140,
			filterOperators: createDateRangeFilterOperator(t.filterPanel.between),
			renderCell: (params: GridRenderCellParams<ClientClass>) => {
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
			renderCell: (params: GridRenderCellParams<ClientClass>) => {
				const actions = [];

				// View action - available for all roles
				if (role === 'Caissier' || role === 'Lecture' || role === 'Comptable' || role === 'Commercial') {
					actions.push({
						label: t.common.view,
						icon: <VisibilityIcon />,
						onClick: () => router.push(CLIENTS_VIEW(params.row.id, company_id)),
						color: 'info' as const,
					});
				}

				// Edit, Delete, Archive actions - only for Caissier and Commercial
				if (role === 'Caissier' || role === 'Commercial') {
					actions.push(
						{
							label: t.common.edit,
							icon: <EditIcon />,
							onClick: () => router.push(CLIENTS_EDIT(params.row.id, company_id)),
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
	];

	return (
		<>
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
							onClick={() => router.push(CLIENTS_ADD(company_id))}
							sx={{
								whiteSpace: 'nowrap',
								px: { xs: 1.5, sm: 2, md: 3 },
								py: { xs: 0.8, sm: 1, md: 1 },
								fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
							}}
							startIcon={<AddIcon fontSize="small" />}
						>
							{t.clients.newClient}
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
							{t.clients.bulkDeleteBtn(selectedIds.length)}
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
							{archived ? t.clients.bulkUnarchiveBtn(selectedIds.length) : t.clients.bulkArchiveBtn(selectedIds.length)}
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
				checkboxSelection={role === 'Caissier' || role === 'Commercial'}
				onSelectionChange={handleSelectionChange}
				selectedIds={selectedIds}
				totalMatchingCount={data?.count}
				onSelectAllMatchingClick={handleSelectAllMatching}
				selectAllMatchingLoading={isLoadingAllIds}
				isAllMatchingSelected={isAllMatchingSelected}
				onClearAllMatchingSelected={handleClearAllMatching}
			/>
			{showDeleteModal && (
				<ActionModals
					title={t.clients.deleteModalTitle}
					titleIcon={<DeleteIcon />}
					titleIconColor="#D32F2F"
					body={t.clients.deleteModalBody}
					actions={deleteModalActions}
				/>
			)}
			{showArchiveModal && (
				<ActionModals
					title={archived ? t.clients.unarchiveModalTitle : t.clients.archiveModalTitle}
					titleIcon={<ArchiveIcon />}
					titleIconColor="#ED6C02"
					body={archived ? t.clients.unarchiveModalBody : t.clients.archiveModalBody}
					actions={archiveModalActions}
				/>
			)}
			{showBulkDeleteModal && (
				<ActionModals
					title={t.clients.bulkDeleteModalTitle(selectedIds.length)}
					titleIcon={<DeleteIcon />}
					titleIconColor="#D32F2F"
					body={t.clients.bulkDeleteModalBody(selectedIds.length)}
					actions={bulkDeleteModalActions}
				/>
			)}
			{showBulkArchiveModal && (
				<ActionModals
					title={
						bulkArchiveAction === 'archive'
							? t.clients.bulkArchiveModalTitle(selectedIds.length)
							: t.clients.bulkUnarchiveModalTitle(selectedIds.length)
					}
					titleIcon={bulkArchiveAction === 'archive' ? <ArchiveIcon /> : <UnarchiveIcon />}
					titleIconColor="#ED6C02"
					body={
						bulkArchiveAction === 'archive'
							? t.clients.bulkArchiveModalBody(selectedIds.length)
							: t.clients.bulkUnarchiveModalBody(selectedIds.length)
					}
					actions={bulkArchiveModalActions}
				/>
			)}
		</>
	);
};

const ClientsListClient: FC<Props> = ({ session, archived }) => {
	const { t } = useLanguage();
	return (
		<CompanyDocumentsWrapperList session={session} title={archived ? t.clients.archivedTitle : t.clients.listTitle}>
			{({ company_id, role, raison_sociale }) => (
				<FormikContent
					archived={archived}
					session={session}
					company_id={company_id}
					company_raison_sociale={raison_sociale}
					role={role}
				/>
			)}
		</CompanyDocumentsWrapperList>
	);
};

export default ClientsListClient;
