'use client';

import { ExportableDataGrid } from '@/components/shared/gridExport/exportableDataGrid';
import { useState, type FC, type ChangeEvent } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { Add as AddIcon, InfoOutlined as InfoIcon } from '@mui/icons-material';
import type { ArticleClass } from '@/models/classes';
import {
	GridColDef,
	GridFilterModel,
	GridPaginationModel,
	GridRenderCellParams,
	GridRowId,
	GridRowSelectionModel,
} from '@mui/x-data-grid';
import { frFR } from '@mui/x-data-grid/locales';
import DarkTooltip from '@/components/htmlElements/tooltip/darkTooltip/darkTooltip';
import { formatNumberWithSpaces, parseNumber } from '@/utils/helpers';
import FormattedNumberInput from '@/components/formikElements/formattedNumberInput/formattedNumberInput';
import CustomDropDownSelect from '@/components/formikElements/customDropDownSelect/customDropDownSelect';
import { customGridDropdownTheme, gridInputTheme } from '@/utils/themes';
import { remiseTypeItemsList } from '@/utils/rawData';
import type { TypeRemiseType } from '@/types/devisTypes';
import { useLanguage } from '@/utils/hooks';
import { useGetArticlesListQuery } from '@/store/services/article';
import type { PaginationResponseType } from '@/types/_initTypes';
import type { SelectedArticlePopupValues, ArticlePopupValues, AddArticleModalProps } from '@/types/articleTypes';

const gridFieldTheme = gridInputTheme();
const gridSelectTheme = customGridDropdownTheme();

const AddArticleModal: FC<AddArticleModalProps> = ({
	open,
	onClose,
	companyId,
	selectedArticles,
	setSelectedArticles,
	onAdd,
	existingArticleIds,
	existingArticleLineValues = {},
	documentDevise,
	disableRemise = false,
}) => {
	const { t, language } = useLanguage();
	const [articlePopupValues, setArticlePopupValues] = useState<Record<number, ArticlePopupValues>>({});
	const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });
	const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [], quickFilterValues: [] });

	const resetModalState = () => {
		setArticlePopupValues({});
		setPaginationModel({ page: 0, pageSize: 10 });
		setFilterModel({ items: [], quickFilterValues: [] });
	};

	const searchTerm = (filterModel.quickFilterValues ?? []).join(' ').trim();

	const { data: rawArticlesData, isLoading } = useGetArticlesListQuery(
		{
			company_id: companyId,
			with_pagination: true,
			page: paginationModel.page + 1,
			pageSize: paginationModel.pageSize,
			search: searchTerm || undefined,
			archived: false,
			...(documentDevise && documentDevise !== 'MAD' ? { devise_prix_vente: documentDevise } : {}),
		},
		{ skip: !open },
	);
	const paginatedArticles = rawArticlesData as PaginationResponseType<Partial<ArticleClass>> | undefined;
	const articles = paginatedArticles?.results ?? [];
	const totalArticlesCount = paginatedArticles?.count ?? 0;

	const availableArticles = articles.filter((article) => {
		if (!article.id) return false;
		// If document has a currency set, filter by matching devise_prix_vente
		if (documentDevise && documentDevise !== 'MAD') {
			return article.devise_prix_vente === documentDevise;
		}
		return true;
	});

	const getRowPopupValues = (articleId: number): ArticlePopupValues => {
		const existingValues = articlePopupValues[articleId];
		const existingLine = existingArticleLineValues[articleId];
		return {
			quantity: existingValues?.quantity ?? existingLine?.quantity ?? 1,
			remise_type: existingValues?.remise_type ?? existingLine?.remise_type ?? '',
			remise: existingValues?.remise ?? existingLine?.remise ?? 0,
		};
	};

	const setRowPopupValues = (articleId: number, values: Partial<ArticlePopupValues>) => {
		setArticlePopupValues((prev) => ({
			...prev,
			[articleId]: {
				...(prev[articleId] ?? {
					quantity: existingArticleLineValues[articleId]?.quantity ?? 1,
					remise_type: existingArticleLineValues[articleId]?.remise_type ?? '',
					remise: existingArticleLineValues[articleId]?.remise ?? 0,
				}),
				...values,
			},
		}));
	};

	const rows = availableArticles.map((article) => {
		const popupValues = article.id
			? getRowPopupValues(article.id)
			: { quantity: 1, remise_type: '' as TypeRemiseType, remise: 0 };
		return {
			...article,
			quantity: popupValues.quantity,
			remise_type: popupValues.remise_type,
			remise: popupValues.remise,
			status:
				article.id && existingArticleIds.has(article.id)
					? t.addArticleModal.statusExisting
					: t.addArticleModal.statusNew,
		};
	});

	const columns: GridColDef[] = [
		{
			field: 'status',
			valueFormatter: (value: string | null) => value ?? t.addArticleModal.statusNew,
			headerName: t.addArticleModal.statusHeader,
			flex: 0.8,
			minWidth: 110,
			renderCell: (params: GridRenderCellParams) => {
				const value = String(params.value ?? t.addArticleModal.statusNew);
				const color = value === t.addArticleModal.statusExisting ? '#0274d7' : '#2e7d32';
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%', color, fontWeight: 600 }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'reference',
			headerName: t.addArticleModal.colReference,
			flex: 0.8,
			minWidth: 90,
			renderCell: (params: GridRenderCellParams) => {
				const value = String(params.value ?? '');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'designation',
			headerName: t.addArticleModal.colDesignation,
			flex: 1.5,
			minWidth: 130,
			renderCell: (params: GridRenderCellParams) => {
				const value = String(params.value ?? '');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'marque_name',
			headerName: t.addArticleModal.colMarque,
			flex: 1,
			minWidth: 100,
			renderCell: (params: GridRenderCellParams) => {
				const value = String(params.value ?? '');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'categorie_name',
			headerName: t.addArticleModal.colCategorie,
			flex: 1,
			minWidth: 100,
			renderCell: (params: GridRenderCellParams) => {
				const value = String(params.value ?? '');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'unite_name',
			headerName: t.addArticleModal.colUnite,
			flex: 0.7,
			minWidth: 80,
			renderCell: (params: GridRenderCellParams) => {
				const value = String(params.value ?? '');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'available_quantity',
			valueFormatter: (_value: unknown, row: (typeof rows)[number]) => new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 3 }).format(Number(row.available_quantity ?? 0)) + ' ' + t.addArticleModal.stockAvailableShort,
			headerName: t.addArticleModal.colStock,
			description: t.addArticleModal.stockAvailableHelp,
			type: 'number' as const,
			minWidth: 115,
			flex: 0.8,
			filterable: false,
			renderCell: (params: GridRenderCellParams<Partial<ArticleClass>>) => {
				if (!params.row.stock_management_enabled || params.row.type_article !== 'Produit') return '—';
				const available = Number(params.row.available_quantity ?? 0);
				const physical = Number(params.row.physical_quantity ?? 0);
				const reserved = Number(params.row.reserved_quantity ?? 0);
				const formatStock = (value: number) =>
					new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 3 }).format(value);
				return (
					<DarkTooltip
						title={
							<Box sx={{ py: 0.5 }}>
								<div>
									{t.addArticleModal.stockPhysical} : {formatStock(physical)}
								</div>
								<div>
									{t.addArticleModal.stockReserved} : {formatStock(reserved)}
								</div>
								<Box sx={{ fontWeight: 700, mt: 0.5 }}>
									{t.addArticleModal.stockAvailable} : {formatStock(available)}
								</Box>
							</Box>
						}
					>
						<Box
							tabIndex={params.hasFocus ? 0 : -1}
							aria-label={`${t.addArticleModal.stockAvailable} : ${formatStock(available)}`}
							sx={{ height: '100%', display: 'flex', alignItems: 'center', gap: 0.5, cursor: 'help' }}
						>
							<Typography
								variant="body2"
								noWrap
								sx={{ fontWeight: 600 }}
								color={available > 0 ? 'success.main' : available < 0 ? 'error.main' : 'text.secondary'}
							>
								{formatStock(available)} {t.addArticleModal.stockAvailableShort}
							</Typography>
							<InfoIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'prix_achat',
			valueFormatter: (_value: unknown, row: (typeof rows)[number]) => formatNumberWithSpaces(row.prix_achat ?? 0, 2) + ' ' + (row.devise_prix_achat || 'MAD'),
			headerName: t.addArticleModal.colPrixAchat,
			flex: 1,
			minWidth: 110,
			renderCell: (params: GridRenderCellParams) => {
				const value =
					formatNumberWithSpaces(params.row.prix_achat ?? 0, 2) + ' ' + (params.row.devise_prix_achat || 'MAD');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'prix_vente',
			valueFormatter: (_value: unknown, row: (typeof rows)[number]) => formatNumberWithSpaces(row.prix_vente ?? 0, 2) + ' ' + (row.devise_prix_vente || 'MAD'),
			headerName: disableRemise ? t.documentForm.colPrixUnitaire : t.addArticleModal.colPrixVente,
			flex: 1,
			minWidth: 110,
			renderCell: (params: GridRenderCellParams) => {
				const value =
					formatNumberWithSpaces(params.row.prix_vente ?? 0, 2) + ' ' + (params.row.devise_prix_vente || 'MAD');
				return (
					<DarkTooltip title={value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{value}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'quantity',
			valueFormatter: (_value: unknown, row: (typeof rows)[number]) => [formatNumberWithSpaces(getRowPopupValues(Number(row.id)).quantity, 2), row.unite_name].filter(Boolean).join(' '),
			headerName: t.addArticleModal.colQuantite,
			flex: 0.9,
			minWidth: 120,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams) => {
				const articleId = Number(params.row.id);
				const rowValues = getRowPopupValues(articleId);
				const uniteName = String(params.row.unite_name ?? '');
				return (
					<Box
						sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}
						onClick={(e) => e.stopPropagation()}
					>
						<FormattedNumberInput
							id={`popup_quantity_${articleId}`}
							type="text"
							value={rowValues.quantity}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								const raw = (e.target as HTMLInputElement).value;
								const parsed = parseNumber(raw);
								if (parsed !== null && parsed < 0.01) return;
								setRowPopupValues(articleId, { quantity: parsed === null ? raw : parsed });
							}}
							fullWidth
							size="small"
							theme={gridFieldTheme}
							decimals={2}
							endIcon={uniteName ? <Typography variant="caption">{uniteName}</Typography> : undefined}
							slotProps={{ input: { style: { textAlign: 'center' } } }}
						/>
					</Box>
				);
			},
		},
		{
			field: 'remise_type',
			valueFormatter: (_value: unknown, row: (typeof rows)[number]) => getRowPopupValues(Number(row.id)).remise_type || '',
			headerName: t.addArticleModal.colTypeRemise,
			flex: 1,
			minWidth: 140,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams) => {
				const articleId = Number(params.row.id);
				const rowValues = getRowPopupValues(articleId);
				return (
					<Box
						sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}
						onClick={(e) => e.stopPropagation()}
					>
						<CustomDropDownSelect
							id={`popup_remise_type_${articleId}`}
							label={t.addArticleModal.typeLabel}
							items={remiseTypeItemsList}
							theme={gridSelectTheme}
							size="small"
							value={rowValues.remise_type || ''}
							onChange={(e) => {
								const nextType = (e.target.value as TypeRemiseType) || '';
								setRowPopupValues(articleId, {
									remise_type: nextType,
									remise: nextType ? rowValues.remise : 0,
								});
							}}
						/>
					</Box>
				);
			},
		},
		{
			field: 'remise',
			valueFormatter: (_value: unknown, row: (typeof rows)[number]) => {
		const { remise, remise_type } = getRowPopupValues(Number(row.id));
		return formatNumberWithSpaces(remise, 2) + ' ' + (remise_type === 'Pourcentage' ? '%' : row.devise_prix_vente || documentDevise || 'MAD');
	},
			headerName: t.addArticleModal.colRemise,
			flex: 0.9,
			minWidth: 130,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams) => {
				const articleId = Number(params.row.id);
				const rowValues = getRowPopupValues(articleId);
				return (
					<Box
						sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}
						onClick={(e) => e.stopPropagation()}
					>
						<FormattedNumberInput
							id={`popup_remise_${articleId}`}
							type="text"
							value={rowValues.remise}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								const raw = (e.target as HTMLInputElement).value;
								const parsed = parseNumber(raw);
								if (parsed !== null && parsed < 0) return;
								setRowPopupValues(articleId, { remise: parsed === null ? raw : parsed });
							}}
							fullWidth
							size="small"
							theme={gridFieldTheme}
							disabled={!rowValues.remise_type}
							decimals={2}
							endIcon={
								<Typography variant="caption">
									{rowValues.remise_type === 'Pourcentage'
										? '%'
										: params.row.devise_prix_vente || documentDevise || 'MAD'}
								</Typography>
							}
							slotProps={{ input: { style: { textAlign: 'center' } } }}
						/>
					</Box>
				);
			},
		},
	].filter((column) => {
		if (!disableRemise) return true;
		return !['prix_achat', 'remise_type', 'remise'].includes(column.field);
	});

	// Build the selection object expected by MUI v6: { type: 'include'|'exclude', ids: Set<GridRowId> }
	const rowSelectionModelLocal: GridRowSelectionModel = {
		type: 'include',
		ids: new Set(Array.from(selectedArticles).map((n) => n as GridRowId)),
	};

	return (
		<Dialog
			open={open}
			onClose={() => {
				resetModalState();
				onClose();
			}}
			maxWidth="lg"
			fullWidth
		>
			<DialogTitle>
				<Stack
					direction="row"
					spacing={2}
					sx={{
						alignItems: 'center',
					}}
				>
					<AddIcon color="primary" />
					<Typography variant="h6">{t.addArticleModal.title}</Typography>
				</Stack>
			</DialogTitle>
			<DialogContent>
				<Stack spacing={2} sx={{ mt: 1 }}>
					<Box sx={{ height: 450, width: '100%' }}>
						<ExportableDataGrid
							showToolbar={true}
							slotProps={{
								toolbar: {
									showQuickFilter: true,
									quickFilterProps: { debounceMs: 500 },
								},
							}}
							loading={isLoading}
							rows={rows}
							columns={columns}
							rowCount={totalArticlesCount}
							paginationMode="server"
							paginationModel={paginationModel}
							onPaginationModelChange={setPaginationModel}
							filterMode="server"
							filterModel={filterModel}
							onFilterModelChange={(model) => {
								setFilterModel(model);
								setPaginationModel((prev) => ({ ...prev, page: 0 }));
							}}
							checkboxSelection
							disableRowSelectionOnClick
							rowSelectionModel={rowSelectionModelLocal}
							onRowSelectionModelChange={(newSelection: GridRowSelectionModel | GridRowId[]) => {
								let idsArray: GridRowId[] = [];
								if (Array.isArray(newSelection)) {
									// array of ids
									idsArray = newSelection;
								} else if (newSelection && typeof newSelection === 'object' && 'ids' in newSelection) {
									const sel = newSelection as { type?: 'include' | 'exclude'; ids: Set<GridRowId> };
									if (!sel.type || sel.type === 'include') {
										// explicit list of selected ids
										idsArray = Array.from(sel.ids);
									} else if (sel.type === 'exclude') {
										// "all except these" -> compute selected as all available row ids minus excluded ones
										idsArray = rows
											.map((a) => a.id)
											.filter((id) => id !== undefined && !sel.ids.has(id as GridRowId)) as GridRowId[];
									}
								}
								setSelectedArticles(new Set(idsArray.map((id) => Number(id))));
							}}
							localeText={frFR.components.MuiDataGrid.defaultProps.localeText}
							pageSizeOptions={[5, 10, 25, 50, 100]}
							initialState={{
								pagination: { paginationModel: { pageSize: 10, page: 0 } },
							}}
							sx={{
								height: '100%',
								'& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' },
								'& .MuiDataGrid-row:hover': { cursor: 'pointer' },
							}}
						/>
					</Box>
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button
					onClick={() => {
						resetModalState();
						onClose();
					}}
				>
					{t.addArticleModal.cancelBtn}
				</Button>
				<Button
					variant="contained"
					onClick={() => {
						const payload: SelectedArticlePopupValues[] = Array.from(selectedArticles).map((articleId) => {
							const values = getRowPopupValues(articleId);
							const articleData = availableArticles.find((article) => article.id === articleId) ?? { id: articleId };
							return {
								articleId,
								articleData,
								quantity: values.quantity,
								remise_type: disableRemise ? '' : values.remise_type || '',
								remise: disableRemise ? 0 : values.remise,
							};
						});
						resetModalState();
						onAdd(payload);
					}}
					disabled={selectedArticles.size === 0}
					startIcon={<AddIcon />}
				>
					{t.addArticleModal.addBtn(selectedArticles.size)}
				</Button>
			</DialogActions>
		</Dialog>
	);
};

export default AddArticleModal;
