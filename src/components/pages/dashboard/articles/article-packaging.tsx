'use client';

import { Add, DeleteOutlined, Inventory2Outlined } from '@mui/icons-material';
import { Box, Button, Divider, IconButton, Radio, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { getIn, type FormikProps } from 'formik';
import type { ArticleSchemaType, Conditionnement } from '@/types/articleTypes';

type Props = { formik: FormikProps<ArticleSchemaType>; unit?: string };

export default function ArticlePackaging({ formik, unit }: Props) {
	const items = formik.values.conditionnements ?? [];
	const update = (next: Conditionnement[]) => void formik.setFieldValue('conditionnements', next);
	const message = (index: number, field: keyof Conditionnement) => {
		const path = ['conditionnements', String(index), field];
		return formik.submitCount || getIn(formik.touched, path) ? getIn(formik.errors, path) : undefined;
	};
	return (
		<Stack spacing={2}>
			<Divider />
			<Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
				<Inventory2Outlined color="primary" fontSize="small" />
				<Typography variant="subtitle1" sx={{ fontWeight: 600, flex: 1 }}>
					Conditionnements
				</Typography>
				<Button
					type="button"
					size="small"
					startIcon={<Add />}
					onClick={() => update([...items, { nom: '', quantite: '' }])}
					aria-label="Ajouter un conditionnement"
				>
					Ajouter
				</Button>
			</Stack>
			{items.length > 0 && (
				<Typography variant="body2" color="text.secondary">
					Sélectionnez le conditionnement par défaut. En logistique, les boutons + et − ajoutent ou retirent un colis.
				</Typography>
			)}
			{items.map((item, i) => {
				const path = 'conditionnements.' + i;
				const labelError = message(i, 'nom');
				const sizeError = message(i, 'quantite');
				return (
					<Box
						key={i}
						sx={{
							display: 'grid',
							alignItems: 'start',
							gap: 1,
							gridTemplateColumns: { xs: 'auto minmax(0,1fr) auto', sm: 'auto minmax(0,1fr) minmax(0,1fr) auto' },
						}}
					>
						<Tooltip title="Utiliser par défaut">
							<Radio
								checked={i === 0}
								size="small"
								slotProps={{ input: { 'aria-label': 'Par défaut ' + (item.nom || i + 1) } }}
								onChange={() => update([item, ...items.filter((_, j) => i !== j)])}
							/>
						</Tooltip>
						<TextField
							size="small"
							label="Nom"
							placeholder="Carton, palette…"
							name={path + '.nom'}
							value={item.nom}
							onChange={formik.handleChange}
							onBlur={formik.handleBlur}
							error={!!labelError}
							helperText={labelError}
							slotProps={{ htmlInput: { maxLength: 60 } }}
						/>
						<TextField
							size="small"
							label={'Quantité par colis' + (unit ? ' (' + unit + ')' : '')}
							name={path + '.quantite'}
							placeholder="5,12"
							value={item.quantite.replace('.', ',')}
							onChange={formik.handleChange}
							onBlur={formik.handleBlur}
							error={!!sizeError}
							helperText={sizeError}
							slotProps={{ htmlInput: { inputMode: 'decimal' } }}
							sx={{ gridColumn: { xs: 2, sm: 'auto' } }}
						/>
						<Tooltip title="Supprimer">
							<IconButton
								color="error"
								aria-label={'Supprimer le conditionnement ' + (item.nom || i + 1)}
								onClick={() => update(items.filter((_, j) => i !== j))}
								sx={{ gridColumn: { xs: 3, sm: 4 }, gridRow: 1 }}
							>
								<DeleteOutlined fontSize="small" />
							</IconButton>
						</Tooltip>
					</Box>
				);
			})}
		</Stack>
	);
}
