'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	IconButton,
	InputAdornment,
	MenuItem,
	Select,
	Stack,
	TextField,
	Tooltip,
	Typography,
} from '@mui/material';
import { Add, AddCircleOutlined, Delete, Inventory2, Remove } from '@mui/icons-material';
import { type GridColDef, type GridRenderCellParams, gridPageSizeSelector, useGridApiRef } from '@mui/x-data-grid';
import LinesGrid from '@/components/shared/linesGrid/linesGrid';
import DarkTooltip from '@/components/htmlElements/tooltip/darkTooltip/darkTooltip';
import FormattedNumberInput from '@/components/formikElements/formattedNumberInput/formattedNumberInput';
import type { LogistiqueLine } from '@/types/logistiqueTypes';
import type { PurchaseLineValues, SupplierPurchaseProformaFieldsProps } from '@/types/supplierPurchaseTypes';
import { formatLogistiqueMoney, formatNumberWithSpaces } from '@/utils/helpers';
import {
	purchaseLineCents,
	purchaseLineFromArticle,
	purchasePriceDecimals,
	withPurchaseLines,
} from '@/utils/logisticsPurchaseLines';
import { gridInputTheme } from '@/utils/themes';

type Editor = Pick<
	SupplierPurchaseProformaFieldsProps,
	'formik' | 'articles' | 'setSearch' | 'disabled' | 'addNewArticle' | 'loadingArticles' | 'errorFor' | 't'
> & { isCorrection?: boolean };
type Props = {
	lines: readonly (LogistiqueLine | PurchaseLineValues)[];
	currency: string;
	editor?: Editor;
	children?: ReactNode;
};

const inputTheme = gridInputTheme();
const qty = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });
function rowFor(line: LogistiqueLine | PurchaseLineValues, index: number, currency: string, editing: boolean) {
	const quantity = line.quantity === '' ? null : Number(line.quantity);
	const packages = line.conditionnements ?? [];
	const selected = line.conditionnement;
	const choices =
		selected && !packages.some((item) => item.nom === selected.nom && item.quantite === selected.quantite)
			? [selected, ...packages]
			: packages;
	const pack = selected ?? (editing ? choices[0] : undefined);
	const price = line.prix_achat === '' ? null : Number(line.prix_achat);
	return {
		// A reference may occur several times. Formik paths always refer to the unfiltered array.
		id: line.id ?? `draft-${index}`,
		index,
		photo: line.photo,
		article: line.article,
		reference: line.article_reference,
		designation: line.designation,
		label: [line.article_reference, line.designation].filter(Boolean).join(' : '),
		marque: 'marque_name' in line ? line.marque_name : line.brand_name,
		categorie: line.categorie_name,
		unit: line.unite_name,
		choices,
		pack,
		packageLabel: pack ? [pack.nom, qty.format(Number(pack.quantite)), line.unite_name].filter(Boolean).join(' ') : '',
		price,
		quantity,
		currency: 'devise_prix_achat' in line ? line.devise_prix_achat || currency : currency,
		total:
			'total_achat' in line && line.total_achat != null
				? Number(line.total_achat)
				: quantity != null && price != null
					? purchaseLineCents(quantity, price) / 100
					: null,
	};
}
type Row = ReturnType<typeof rowFor>;
type Cell = GridRenderCellParams<Row>;
const money = (value: number | null, row: Row) => (value == null ? '-' : formatLogistiqueMoney(value, row.currency));

function ArticleInput({ row, editor }: { row: Row; editor: Editor }) {
	const { formik, articles, errorFor, setSearch, addNewArticle, loadingArticles, disabled, t } = editor;
	const { article, label, index } = row;
	const name = `lignes.${index}.article`;
	const selected = useMemo(() => (article ? { id: article, label } : null), [article, label]);
	const error = errorFor(name);
	const choose = (item?: Editor['articles'][number]) => {
		if (item?.id === article) return;
		void formik.setValues((previous) =>
			withPurchaseLines(
				previous,
				previous.lignes.map((line, i) =>
					i === index
						? purchaseLineFromArticle(
								item,
								previous.devise_proforma_fournisseur,
								line.quantityIsDefault ? undefined : line.quantity,
							)
						: line,
				),
				articles,
				{ preserveMerchandise: editor.isCorrection },
			),
		);
		setSearch('');
	};
	return (
		<Tooltip title={error || label} placement="top" disableInteractive arrow>
			<Box
				sx={{ width: '100%', minWidth: 0, display: 'flex', alignItems: 'center', height: '100%', lineHeight: 'normal' }}
				onKeyDown={(event) => {
					if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
					event.stopPropagation();
				}}
			>
				<Autocomplete
					sx={{
						display: 'flex',
						alignItems: 'center',
						'& .MuiInputBase-root': { alignItems: 'center' },
						'& .MuiAutocomplete-endAdornment': { top: '50%', transform: 'translateY(-50%)' },
					}}
					size="small"
					fullWidth
					id={name}
					value={selected}
					disabled={disabled}
					options={articles
						.filter((a) => a.id)
						.map((a) => ({ id: a.id!, label: [a.reference, a.designation].filter(Boolean).join(' : ') }))}
					getOptionKey={(item) => item.id}
					getOptionLabel={(item) => item.label}
					isOptionEqualToValue={(item, current) => item.id === current.id}
					filterOptions={(options) => options}
					onInputChange={(_, input, reason) => {
						if (reason === 'input' || reason === 'clear') setSearch(input);
					}}
					onBlur={() => {
						setSearch('');
						void formik.setFieldTouched(name, true);
					}}
					onChange={(_, item) => choose(articles.find((a) => a.id === item?.id))}
					noOptionsText={loadingArticles ? 'Recherche en cours…' : 'Aucun article trouvé'}
					renderInput={(params) => (
						<TextField
							{...params}
							placeholder="Article *"
							variant="standard"
							error={!!error}
							slotProps={{
								htmlInput: {
									...params.slotProps.htmlInput,
									'aria-label': 'Article : référence et désignation',
									'aria-required': true,
								},
								input: {
									...params.slotProps.input,
									disableUnderline: true,
									endAdornment: (
										<>
											{!article && (
												<InputAdornment position="end">
													<Tooltip title="Créer un article dans le catalogue">
														<IconButton
															size="small"
															color="primary"
															aria-label={t.common.add}
															disabled={disabled}
															onClick={() => addNewArticle(choose)}
														>
															<AddCircleOutlined fontSize="small" />
														</IconButton>
													</Tooltip>
												</InputAdornment>
											)}
											{params.slotProps.input.endAdornment}
										</>
									),
								},
							}}
							sx={{
								'& .MuiInputBase-input': { fontSize: '0.875rem', textOverflow: 'ellipsis' },
								'& .MuiInputBase-input::placeholder': { color: error ? 'error.main' : 'inherit', opacity: 0.7 },
							}}
						/>
					)}
				/>
			</Box>
		</Tooltip>
	);
}

function NumberCell({ row, editor, field }: { row: Row; editor: Editor; field: 'quantity' | 'prix_achat' }) {
	const { formik, errorFor, disabled } = editor;
	const isQty = field === 'quantity';
	const name = `lignes.${row.index}.${field}`;
	const error = errorFor(name);
	const unit = isQty ? row.unit : row.currency;
	const current = row.quantity ?? 0;
	const increment = Number(row.pack?.quantite ?? 1);
	const stepLabel = [qty.format(increment), row.unit].filter(Boolean).join(' ');
	const setQuantity = (quantity: string) => {
		const line = formik.values.lignes[row.index];
		void formik.setFieldValue('lignes.' + row.index, {
			...line,
			quantity,
			conditionnement: row.pack,
			quantityIsDefault: false,
		});
	};
	const step = (delta: number) => {
		const next = (Math.round(current * 1000) + delta * Math.round(increment * 1000)) / 1000;
		if (!Number.isFinite(next) || next <= 0 || next > 9999999.999) return;
		setQuantity(String(next));
		void formik.setFieldTouched(name, true, false);
	};
	return (
		<Tooltip title={error || ''} arrow>
			<Stack
				direction="row"
				sx={{
					alignItems: 'center',
					width: '100%',
					minWidth: 0,
					'& .MuiInputBase-input': isQty
						? {
								textAlign: unit ? 'right' : 'center',
								fontWeight: 600,
								px: 0,
								minWidth: '1ch',
								width: unit ? '5ch' : '100%',
								'@supports (field-sizing: content)': { fieldSizing: 'content', width: 'auto' },
							}
						: {
								px: 0,
								minWidth: '1ch',
								'@supports (field-sizing: content)': { fieldSizing: 'content', width: 'auto' },
							},
					'& .MuiInputAdornment-root': { ml: '4px', flexShrink: 0, maxWidth: isQty ? '52%' : 'none' },
					'& .MuiInputAdornment-root .MuiTypography-root': {
						fontSize: '0.8rem',
						whiteSpace: 'nowrap',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
					},
					'& .MuiFormControl-root': { minWidth: 0 },
					'& .MuiOutlinedInput-root': isQty ? { px: 0, justifyContent: 'center' } : { px: 0 },
					'& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': { border: 'none' },
					'& .MuiOutlinedInput-root.Mui-focused': { backgroundColor: 'action.focus' },
					'& .MuiOutlinedInput-root.Mui-error': { boxShadow: 'inset 0 -2px', color: 'error.main' },
				}}
				onKeyDown={(e) => {
					if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
					e.stopPropagation();
				}}
			>
				{isQty && (
					<IconButton
						size="small"
						aria-label="Diminuer"
						title={'Retirer ' + stepLabel}
						disabled={disabled || !Number.isFinite(current) || current <= increment}
						onClick={() => step(-1)}
					>
						<Remove fontSize="small" />
					</IconButton>
				)}
				<FormattedNumberInput
					id={name}
					type="text"
					placeholder={isQty ? '1' : '0,00'}
					value={formik.values.lignes[row.index]?.[field] ?? ''}
					onChange={isQty ? (event) => setQuantity(event.target.value) : formik.handleChange(name)}
					onBlur={formik.handleBlur(name)}
					fullWidth
					size="small"
					theme={inputTheme}
					error={!!error}
					disabled={disabled}
					endIcon={
						unit ? (
							<Typography component="span" title={unit}>
								{unit}
							</Typography>
						) : undefined
					}
					decimals={isQty ? 3 : purchasePriceDecimals(row.price)}
					trimTrailingZeros={isQty}
					slotProps={{
						htmlInput: {
							'aria-label': isQty ? 'Quantité achetée' : `Prix unitaire d’achat (${row.currency})`,
							inputMode: 'decimal',
						},
					}}
				/>
				{isQty && (
					<IconButton
						size="small"
						aria-label="Augmenter"
						title={'Ajouter ' + stepLabel}
						disabled={
							disabled ||
							!Number.isFinite(current) ||
							Math.round(current * 1000) + Math.round(increment * 1000) > 9999999999
						}
						onClick={() => step(1)}
					>
						<Add fontSize="small" />
					</IconButton>
				)}
			</Stack>
		</Tooltip>
	);
}

function PhotoCell({ row }: Cell) {
	return row.photo ? (
		<DarkTooltip
			title={
				<Box
					component="img"
					src={row.photo}
					alt={row.reference}
					sx={{ width: 260, height: 260, objectFit: 'contain' }}
				/>
			}
		>
			<Box
				component="img"
				alt={row.reference}
				src={row.photo}
				loading="lazy"
				sx={{ width: 40, height: 40, borderRadius: 1, objectFit: 'cover' }}
			/>
		</DarkTooltip>
	) : (
		<Box
			sx={{ width: 40, height: 40, borderRadius: 1, bgcolor: 'action.hover', display: 'grid', placeItems: 'center' }}
		>
			<Inventory2 color="disabled" fontSize="small" />
		</Box>
	);
}

function textCell({ value }: Cell) {
	return (
		<DarkTooltip title={value ?? ''}>
			<Typography variant="body2" noWrap>
				{value || '-'}
			</Typography>
		</DarkTooltip>
	);
}

function PackageCell({ row, editor }: { row: Row; editor?: Editor }) {
	if (!row.pack) return null;
	if (!editor || row.choices.length === 1)
		return (
			<DarkTooltip title={row.packageLabel}>
				<Typography variant="body2" noWrap>
					{row.packageLabel}
				</Typography>
			</DarkTooltip>
		);
	return (
		<Select
			variant="standard"
			disableUnderline
			fullWidth
			size="small"
			value={row.choices.findIndex((option) => option.nom === row.pack?.nom && option.quantite === row.pack?.quantite)}
			inputProps={{ 'aria-label': 'Conditionnement ligne ' + (row.index + 1) }}
			disabled={editor.disabled}
			sx={{ fontSize: '0.875rem' }}
			onKeyDown={(e) => e.stopPropagation()}
			onChange={(e) =>
				void editor.formik.setFieldValue(
					'lignes.' + row.index + '.conditionnement',
					row.choices[Number(e.target.value)],
				)
			}
		>
			{row.choices.map((option, i) => (
				<MenuItem value={i} key={i}>
					{option.nom} · {qty.format(Number(option.quantite))} {row.unit}
				</MenuItem>
			))}
		</Select>
	);
}

function columnsFor(editor: Editor | undefined, showPackages: boolean): GridColDef<Row>[] {
	const columns: GridColDef<Row>[] = [
		{ field: 'photo', headerName: 'Photo', width: 62, sortable: false, filterable: false, renderCell: PhotoCell },
	];
	if (editor) {
		columns.push({
			field: 'label',
			headerName: 'Article',
			flex: 2,
			minWidth: 216,
			hideable: false,
			renderCell: ({ row }) => <ArticleInput editor={editor} row={row} />,
		});
	} else {
		columns.push(
			{ field: 'reference', headerName: 'Référence', flex: 1.25, minWidth: 150, renderCell: textCell },
			{ field: 'designation', headerName: 'Désignation', flex: 2, minWidth: 190, renderCell: textCell },
		);
	}
	columns.push(
		{ field: 'marque', headerName: 'Marque', flex: 0.85, minWidth: 90, renderCell: textCell },
		{ field: 'categorie', headerName: 'Catégorie', flex: 0.85, minWidth: 90, renderCell: textCell },
		{
			field: 'price',
			headerName: "Prix d'achat",
			type: 'number',
			width: editor ? 156 : 143,
			headerAlign: 'left',
			align: 'left',
			valueFormatter: (value: number | null, row: Row) =>
				value == null ? '-' : [formatNumberWithSpaces(value, purchasePriceDecimals(value)), row.currency].join(' '),
			renderCell: editor ? ({ row }) => <NumberCell row={row} editor={editor} field="prix_achat" /> : undefined,
		},
	);
	if (showPackages)
		columns.push({
			field: 'packageLabel',
			headerName: 'Conditionnement',
			width: 180,
			renderCell: ({ row }) => <PackageCell row={row} editor={editor} />,
		});
	columns.push(
		{
			field: 'quantity',
			headerName: 'Quantité',
			type: 'number',
			width: editor ? 181 : 125,
			headerAlign: 'center',
			align: 'center',
			valueFormatter: (value: number | null, row: Row) =>
				value == null ? '-' : [qty.format(value), row.unit].filter(Boolean).join(' '),
			renderCell: editor ? ({ row }) => <NumberCell row={row} editor={editor} field="quantity" /> : undefined,
		},
		{ field: 'total', headerName: 'Total', type: 'number', minWidth: 129, flex: 0.95, valueFormatter: money },
	);
	if (editor) {
		columns.push({
			field: 'actions',
			headerName: editor.t.common.actions,
			width: 82,
			align: 'center',
			headerAlign: 'center',
			sortable: false,
			filterable: false,
			hideable: false,
			disableColumnMenu: true,
			disableExport: true,
			renderCell: ({ row }) => (
				<IconButton
					size="small"
					color="error"
					disabled={editor.disabled}
					aria-label={`Retirer l’article ${row.index + 1}`}
					onClick={() =>
						void editor.formik.setValues((previous) =>
							withPurchaseLines(
								previous,
								previous.lignes.filter((_, i) => i !== row.index),
								editor.articles,
								{ preserveMerchandise: editor.isCorrection },
							),
						)
					}
				>
					<Delete fontSize="small" />
				</IconButton>
			),
		});
	}
	return columns;
}

export default function SupplierPurchaseArticlesGrid({ lines, currency, editor, children }: Props) {
	const apiRef = useGridApiRef();
	const editing = !!editor;
	const rows = useMemo(() => lines.map((line, i) => rowFor(line, i, currency, editing)), [lines, currency, editing]);
	const showPackages = rows.some((row) => row.pack);
	const columns = useMemo(() => columnsFor(editor, showPackages), [editor, showPackages]);
	const [target, setTarget] = useState({ revision: 0, index: 0, pageSize: 10 });
	// Start a fresh view only to reveal an appended or invalid line hidden by a search or sort.
	const reveal = (index: number) => {
		const pageSize = gridPageSizeSelector(apiRef);
		setTarget((previous) => ({ revision: previous.revision + 1, index, pageSize }));
	};
	useEffect(() => {
		if (target.revision) apiRef.current?.scrollToIndexes({ rowIndex: target.index, colIndex: 1 });
	}, [apiRef, target]);
	const errors = editor?.formik.submitCount ? editor.formik.errors.lignes : undefined;
	const invalid = Array.isArray(errors) ? errors.findIndex(Boolean) : -1;
	return (
		<Box
			sx={{
				minWidth: 0,
				'& .MuiCardContent-root > .MuiStack-root:first-of-type': { flexWrap: 'wrap', rowGap: 1 },
				'& .MuiCardContent-root > .MuiStack-root:first-of-type > .MuiButton-root': { ml: 0, whiteSpace: 'nowrap' },
			}}
			onKeyDown={(e) => {
				if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
			}}
		>
			<LinesGrid<Row>
				key={target.revision}
				title="Lignes de la proforma"
				rows={rows}
				columns={columns}
				isLoading={!!editor?.disabled}
				onAddClick={
					editor
						? () => {
								void editor.formik.setFieldValue('lignes', [...lines, purchaseLineFromArticle(undefined, currency)]);
								reveal(lines.length);
							}
						: undefined
				}
				gridProps={{
					apiRef,
					'aria-label': 'Articles de la proforma fournisseur',
					ignoreDiacritics: true,
					initialState: {
						pagination: {
							paginationModel: { page: Math.floor(target.index / target.pageSize), pageSize: target.pageSize },
						},
					},
					rowHeight: editor ? 64 : 52,
					sx: {
						maxHeight: editor ? 810 : 696,
						'& .MuiDataGrid-cell:focus-within': { outline: 'none' },
						'& .MuiDataGrid-cell:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
						'& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' },
						'& .MuiDataGrid-cell--textRight': { justifyContent: 'flex-end' },
						'& .MuiDataGrid-cell--textCenter': { justifyContent: 'center' },
					},
				}}
			>
				{typeof errors === 'string' && (
					<Alert severity="error" sx={{ mt: 2 }}>
						{errors}
					</Alert>
				)}
				{invalid >= 0 && (
					<Alert
						severity="error"
						sx={{ mt: 2 }}
						action={
							<Button color="inherit" onClick={() => reveal(invalid)}>
								Afficher la ligne
							</Button>
						}
					>
						Vérifiez l’article, la quantité et le prix de la ligne {invalid + 1}.
					</Alert>
				)}
				{children}
			</LinesGrid>
		</Box>
	);
}
