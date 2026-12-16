'use client';

import { Add, Delete, Inventory2, Label, Straighten } from '@mui/icons-material';
import { Box, Button, Card, CardContent, Divider, IconButton, Radio, Stack, Tooltip, Typography } from '@mui/material';
import { getIn, setIn, type FormikProps } from 'formik';
import CustomTextInput from '@/components/formikElements/customTextInput/customTextInput';
import FormattedNumberInput from '@/components/formikElements/formattedNumberInput/formattedNumberInput';
import type { ArticleSchemaType, Conditionnement } from '@/types/articleTypes';
import { useLanguage } from '@/utils/hooks';
import { textInputTheme } from '@/utils/themes';

const inputTheme = textInputTheme();
type Props = { formik: FormikProps<ArticleSchemaType>; unit?: string };

export default function ArticlePackaging({ formik, unit }: Props) {
	const { t } = useLanguage();
	const items = formik.values.conditionnements ?? [];
	const update = (next: Conditionnement[]) => {
		// Keep field feedback with its row after changing the default or removing a package.
		const touched = getIn(formik.touched, 'conditionnements');
		if (Array.isArray(touched)) {
			const byRow = new Map(items.map((item, i) => [item, touched[i]]));
			const nextTouched = next.map((item) => byRow.get(item) ?? {});
			void formik.setTouched(setIn(formik.touched, 'conditionnements', nextTouched), false);
		}
		void formik.setFieldValue('conditionnements', next);
	};
	const message = (index: number, field: keyof Conditionnement) => {
		const path = ['conditionnements', String(index), field];
		return formik.submitCount || getIn(formik.touched, path) ? getIn(formik.errors, path) : undefined;
	};
	return (
		<Card elevation={2} sx={{ borderRadius: 2 }}>
			<CardContent sx={{ p: 3, containerType: 'inline-size' }}>
				<Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
					<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
						<Inventory2 color="primary" />
						<Typography variant="h6" sx={{ fontWeight: 700 }}>
							{t.articles.packagingSection}
						</Typography>
					</Stack>
					<Button
						sx={{
							ml: 'auto',
							'@container (max-width: 365px)': {
								minWidth: 36,
								height: 36,
								p: 0,
								'& .MuiButton-startIcon': { m: 0 },
								'& .add-label': { display: 'none' },
							},
						}}
						title={t.articles.addPackaging}
						type="button"
						size="small"
						variant="outlined"
						startIcon={<Add />}
						onClick={() => update([...items, { nom: '', quantite: '' }])}
						aria-label={t.articles.addPackaging}
					>
						<span className="add-label">{t.common.add}</span>
					</Button>
				</Stack>
				<Divider sx={{ mb: 3 }} />
				<Stack spacing={2.5}>
					<Typography variant="body2" color="text.secondary">
						{items.length ? t.articles.packagingHint : t.articles.packagingEmpty}
					</Typography>
					{items.map((item, i) => {
						const path = 'conditionnements.' + i;
						const labelError = message(i, 'nom');
						const sizeError = message(i, 'quantite');
						return (
							<Stack key={i} direction="row" sx={{ gap: { xs: 0.5, sm: 1.5 }, alignItems: 'flex-start' }}>
								<Tooltip title={t.articles.packagingDefault}>
									<Radio
										checked={i === 0}
										size="small"
										sx={{ mt: 0.25 }}
										slotProps={{ input: { 'aria-label': t.articles.packagingDefault + ' ' + (item.nom || i + 1) } }}
										onChange={() => update([item, ...items.filter((_, j) => i !== j)])}
									/>
								</Tooltip>
								<Box
									sx={{
										flex: 1,
										minWidth: 0,
										display: 'grid',
										gap: 2,
										gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
									}}
								>
									<CustomTextInput
										id={path + '.nom'}
										type="text"
										fullWidth
										size="small"
										label={t.articles.packagingName}
										placeholder={t.articles.packagingExample}
										value={item.nom}
										onChange={formik.handleChange(path + '.nom')}
										onBlur={formik.handleBlur(path + '.nom')}
										error={!!labelError}
										helperText={labelError}
										maxLength={60}
										theme={inputTheme}
										startIcon={<Label fontSize="small" />}
										ai={false}
									/>
									<FormattedNumberInput
										id={path + '.quantite'}
										type="text"
										fullWidth
										size="small"
										label={t.articles.packagingQuantity + (unit ? ' (' + unit + ')' : '')}
										placeholder={t.articles.packagingQuantityExample}
										value={item.quantite}
										onChange={formik.handleChange(path + '.quantite')}
										onBlur={formik.handleBlur(path + '.quantite')}
										error={!!sizeError}
										helperText={sizeError}
										theme={inputTheme}
										startIcon={<Straighten fontSize="small" />}
										decimals={3}
										trimTrailingZeros
										slotProps={{ htmlInput: { inputMode: 'decimal' } }}
									/>
								</Box>
								<Tooltip title={t.common.delete}>
									<IconButton
										type="button"
										color="error"
										aria-label={t.articles.packagingDelete + ' ' + (item.nom || i + 1)}
										onClick={() => update(items.filter((_, j) => i !== j))}
										sx={{ mt: 0.25 }}
									>
										<Delete fontSize="small" />
									</IconButton>
								</Tooltip>
							</Stack>
						);
					})}
				</Stack>
			</CardContent>
		</Card>
	);
}
