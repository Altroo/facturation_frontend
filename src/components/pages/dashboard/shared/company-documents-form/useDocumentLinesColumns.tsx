'use client';

import { type ChangeEvent, type JSX } from 'react';
import { Box, IconButton, InputAdornment, Tooltip, Typography } from '@mui/material';
import { Delete as DeleteIcon, Inventory2 as Inventory2Icon } from '@mui/icons-material';
import type { GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import FormattedNumberInput from '@/components/formikElements/formattedNumberInput/formattedNumberInput';
import CustomDropDownSelect from '@/components/formikElements/customDropDownSelect/customDropDownSelect';
import DarkTooltip from '@/components/htmlElements/tooltip/darkTooltip/darkTooltip';
import { formatNumberWithSpaces, parseNumber, safeParseForInput } from '@/utils/helpers';
import { customGridDropdownTheme, gridInputTheme } from '@/utils/themes';
import { remiseTypeItemsList } from '@/utils/rawData';
import Image from 'next/image';
import { generateRowId } from './companyDocumentFormContent';
import { useLanguage } from '@/utils/hooks';
import type { DeviFactureLineFormValues, UseDocumentLinesColumnsParams } from '@/types/companyDocumentsTypes';

const gridFieldTheme = gridInputTheme();

export const useDocumentLinesColumns = ({
	getLines,
	validationErrors,
	role,
	devise,
	handleLineChangeRef,
	handleDeleteLine,
	getArticleById,
	isNectarCompany = false,
}: UseDocumentLinesColumnsParams): { linesColumns: GridColDef[] } => {
	const { t } = useLanguage();
	const getRowIndexFromParams = (params: GridRenderCellParams): number => {
		const rowIndex =
			typeof params.row === 'object' && params.row !== null && 'rowIndex' in params.row
				? Number((params.row as { rowIndex?: number }).rowIndex)
				: NaN;
		if (Number.isInteger(rowIndex) && rowIndex >= 0) {
			return rowIndex;
		}

		const idStr = String(params.id);
		const lines = getLines();
		const idx = lines.findIndex((l, i) => generateRowId(l.article, i) === idStr);
		return idx >= 0 ? idx : 0;
	};

	const [renderPrixVenteCell, renderQuantityCell, renderRemiseCell] = (() => {
		const prix = (params: GridRenderCellParams) => {
			const rowIndex = getRowIndexFromParams(params);
			const ligne = getLines()[rowIndex];
			const rawValue = ligne?.prix_vente ?? '';
			const inputValue = String(safeParseForInput(String(rawValue ?? '')));
			const errorKey = `ligne_${rowIndex}_prix_vente`;
			const helperText = validationErrors[errorKey] || '';
			const hasError = !!validationErrors[errorKey];
			const devisePrixVente = ligne?.devise_prix_vente || 'MAD';

			if (role === 'Commercial') {
				return (
					<DarkTooltip title={inputValue}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left', width: '100%' }}>
								{inputValue}
							</Typography>
						</Box>
					</DarkTooltip>
				);
			} else {
				return (
					<Tooltip title={helperText} arrow>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
							<FormattedNumberInput
								id={`prix_vente_${rowIndex}`}
								type="text"
								value={rawValue}
								onChange={(e: ChangeEvent<HTMLInputElement>) => {
									const raw = (e.target as HTMLInputElement).value;
									const parsed = parseNumber(raw);
									if (parsed !== null && parsed < 0) return;
									handleLineChangeRef.current(rowIndex, 'prix_vente', parsed === null ? raw : parsed);
								}}
								fullWidth
								size="small"
								theme={gridFieldTheme}
								error={hasError}
								endIcon={<InputAdornment position="end">{devisePrixVente}</InputAdornment>}
								decimals={2}
								slotProps={{ input: { style: { textAlign: 'center' } } }}
							/>
						</Box>
					</Tooltip>
				);
			}
		};
		const quantity = (params: GridRenderCellParams) => {
			const rowIndex = getRowIndexFromParams(params);
			const ligne = getLines()[rowIndex];
			const rawValue = ligne?.quantity ?? '';
			const errorKey = `ligne_${rowIndex}_quantity`;
			const hasError = !!validationErrors[errorKey];
			const article = getArticleById(ligne?.article);
			const uniteName = article?.unite_name || '';
			return (
				<Tooltip title={validationErrors[errorKey] || ''} arrow>
					<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
						<FormattedNumberInput
							id={`quantity_${rowIndex}`}
							type="text"
							value={rawValue}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								const raw = (e.target as HTMLInputElement).value;
								const parsed = parseNumber(raw);
								if (parsed !== null && parsed < 0.01) return;
								handleLineChangeRef.current(rowIndex, 'quantity', parsed === null ? raw : parsed);
							}}
							fullWidth
							size="small"
							theme={gridFieldTheme}
							error={hasError}
							endIcon={uniteName ? <InputAdornment position="end">{uniteName}</InputAdornment> : undefined}
							decimals={2}
							slotProps={{ input: { style: { textAlign: 'center' } } }}
						/>
					</Box>
				</Tooltip>
			);
		};
		const remise = (params: GridRenderCellParams) => {
			const rowIndex = getRowIndexFromParams(params);
			const rawValue = getLines()[rowIndex]?.remise ?? '';
			const errorKey = `ligne_${rowIndex}_remise`;
			const helperText = validationErrors[errorKey] || '';
			const hasError = !!validationErrors[errorKey];
			const remiseTypeValue = getLines()[rowIndex]?.remise_type;
			return (
				<Tooltip title={helperText} arrow>
					<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
						<FormattedNumberInput
							id={`remise_${rowIndex}`}
							type="text"
							value={rawValue}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								const raw = (e.target as HTMLInputElement).value;
								const parsed = parseNumber(raw);
								if (parsed !== null && parsed < 0) return;
								handleLineChangeRef.current(rowIndex, 'remise', parsed === null ? raw : parsed);
							}}
							fullWidth
							size="small"
							theme={gridFieldTheme}
							error={hasError}
							disabled={!remiseTypeValue}
							endIcon={
								remiseTypeValue && (
									<InputAdornment position="end">{remiseTypeValue === 'Pourcentage' ? '%' : devise}</InputAdornment>
								)
							}
							decimals={2}
							slotProps={{ input: { style: { textAlign: 'center' } } }}
						/>
					</Box>
				</Tooltip>
			);
		};
		return [prix, quantity, remise];
	})() as [
		(params: GridRenderCellParams) => JSX.Element,
		(params: GridRenderCellParams) => JSX.Element,
		(params: GridRenderCellParams) => JSX.Element,
	];

	const linesColumns: GridColDef[] = [
		{
			field: 'photo',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => getArticleById(row.article)?.photo ?? '',
			headerName: t.documentForm.colPhoto,
			flex: 0.5,
			minWidth: 60,
			sortable: false,
			filterable: false,
			editable: false,
			renderCell: (params: GridRenderCellParams) => {
				const article = getArticleById(params.row.article);
				return (
					<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
						<DarkTooltip
							title={
								article?.photo ? (
									<Box
										sx={{ width: 260, height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
									>
										<Image
											src={article.photo as string}
											alt={article?.reference as string}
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
							{article?.photo ? (
								<Box
									component="img"
									src={article.photo as string}
									alt={article?.reference as string | undefined}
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
					</Box>
				);
			},
		},
		{
			field: 'reference',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => {
		const article = getArticleById(row.article);
		const value = row.reference || article?.reference || '';
		return article?.archived ? value + ' (' + t.common.archived + ')' : value;
	},
			headerName: t.documentForm.colReference,
			flex: 0.8,
			minWidth: 90,
			renderCell: (params: GridRenderCellParams) => {
				const article = getArticleById(params.row.article);
				const value = params.row.reference || article?.reference || '';
				const isArchived = article?.archived === true;
				return (
					<DarkTooltip title={isArchived ? `${value} (${t.common.archived})` : value}>
						<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 0.5 }}>
							<Typography variant="body2" noWrap sx={{ textAlign: 'left' }}>
								{value}
							</Typography>
							{isArchived && (
								<Typography variant="caption" noWrap sx={{ color: '#ED6C02', fontWeight: 600, whiteSpace: 'nowrap' }}>
									({t.common.archived})
								</Typography>
							)}
						</Box>
					</DarkTooltip>
				);
			},
		},
		{
			field: 'designation',
			headerName: t.documentForm.colDesignation,
			flex: 1,
			minWidth: 90,
			renderCell: (params: GridRenderCellParams) => {
				const value = params.row.designation ?? '';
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
			field: 'marque',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => getArticleById(row.article)?.marque_name ?? '',
			headerName: t.documentForm.colMarque,
			flex: 1,
			minWidth: 100,
			renderCell: (params: GridRenderCellParams) => {
				const article = getArticleById(params.row.article);
				const value = article?.marque_name ?? '';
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
			field: 'categorie',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => getArticleById(row.article)?.categorie_name ?? '',
			headerName: t.documentForm.colCategorie,
			flex: 1,
			minWidth: 100,
			renderCell: (params: GridRenderCellParams) => {
				const article = getArticleById(params.row.article);
				const value = article?.categorie_name ?? '';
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
			field: 'prix_achat',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => formatNumberWithSpaces(row.prix_achat ?? 0, 2) + ' ' + (row.devise_prix_achat || 'MAD'),
			headerName: t.documentForm.colPrixAchat,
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
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => role === 'Commercial' ? String(safeParseForInput(String(row.prix_vente ?? ''))) : formatNumberWithSpaces(row.prix_vente, 2) + ' ' + (row.devise_prix_vente || 'MAD'),
			headerName: isNectarCompany ? t.documentForm.colPrixUnitaire : t.documentForm.colPrixVente,
			flex: 1.8,
			minWidth: 170,
			renderCell: renderPrixVenteCell,
		},
		{
			field: 'quantity',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => [formatNumberWithSpaces(row.quantity, 2), getArticleById(row.article)?.unite_name].filter(Boolean).join(' '),
			headerName: t.documentForm.colQuantite,
			flex: 1.5,
			minWidth: 160,
			renderCell: renderQuantityCell,
		},
		{
			field: 'taxes',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => formatNumberWithSpaces(parseNumber(getArticleById(row.article)?.tva ?? '') ?? 0, 1) + '%',
			headerName: t.documentForm.colTaxes,
			flex: 0.8,
			minWidth: 90,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams) => {
				const rowIndex = getRowIndexFromParams(params);
				const ligne = getLines()[rowIndex];
				const article = getArticleById(ligne?.article);
				const tvaRate = parseNumber(article?.tva ?? '') ?? 0;
				const value = `${formatNumberWithSpaces(tvaRate, 1)}%`;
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
			field: 'montant',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => formatNumberWithSpaces((parseNumber(row.prix_vente ?? '') ?? 0) * (parseNumber(row.quantity ?? '') ?? 1), 2) + ' ' + (row.devise_prix_vente || devise),
			headerName: t.documentForm.colMontant,
			flex: 1,
			minWidth: 120,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams) => {
				const rowIndex = getRowIndexFromParams(params);
				const ligne = getLines()[rowIndex];
				const prixVente = parseNumber(ligne?.prix_vente ?? '') ?? 0;
				const quantity = parseNumber(ligne?.quantity ?? '') ?? 1;
				const amount = prixVente * (Number.isFinite(quantity) ? quantity : 1);
				const value = `${formatNumberWithSpaces(amount, 2)} ${ligne?.devise_prix_vente || devise}`;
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
			field: 'remise_type',
			headerName: t.documentForm.colTypeRemise,
			flex: 1.2,
			minWidth: 150,
			renderCell: (params: GridRenderCellParams) => {
				const rowIndex = getRowIndexFromParams(params);
				const value = getLines()[rowIndex]?.remise_type ?? '';
				const errorKey = `ligne_${rowIndex}_remise`;
				const helperText = validationErrors[errorKey] || '';
				const hasError = !!validationErrors[errorKey];
				return (
					<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
						<Tooltip title={helperText} arrow>
							<CustomDropDownSelect
								id={`remise_type_${rowIndex}`}
								label=""
								size="small"
								error={hasError}
								items={remiseTypeItemsList}
								value={value}
								onChange={(e) => handleLineChangeRef.current(rowIndex, 'remise_type', e.target.value)}
								theme={customGridDropdownTheme()}
							/>
						</Tooltip>
					</Box>
				);
			},
		},
		{
			field: 'remise',
			valueFormatter: (_value: unknown, row: DeviFactureLineFormValues) => formatNumberWithSpaces(row.remise, 2) + (row.remise_type ? (row.remise_type === 'Pourcentage' ? ' %' : ' ' + devise) : ''),
			headerName: t.documentForm.colRemise, flex: 1.2, minWidth: 120, renderCell: renderRemiseCell },
		{
			field: 'actions',
			headerName: t.documentForm.colActions,
			flex: 0.6,
			minWidth: 70,
			sortable: false,
			filterable: false,
			renderCell: (params: GridRenderCellParams) => {
				const rowIndex = getRowIndexFromParams(params);
				return (
					<Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
						<Tooltip title={t.common.delete}>
							<IconButton
								size="small"
								color="error"
								aria-label={t.documentForm.deleteLineAriaLabel}
								onClick={() => handleDeleteLine(rowIndex)}
							>
								<DeleteIcon />
							</IconButton>
						</Tooltip>
					</Box>
				);
			},
		},
	].filter((column) => {
		if (!isNectarCompany) return !['taxes', 'montant'].includes(column.field);
		return !['prix_achat', 'remise_type', 'remise'].includes(column.field);
	});

	return { linesColumns };
};
