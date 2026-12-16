'use client';

import {
	listReturnUrl,
	logisticsArticleReturnUrl,
	runWithCleanup,
	formatNumberWithSpaces,
	getLabelForKey,
	parseNumber,
	setFormikAutoErrors,
	isNectarRaisonSociale,
	calculateSalePriceHT,
	calculateSalePriceTTC,
} from '@/utils/helpers';

import { type ChangeEvent, type FC, type MouseEvent, useState } from 'react';
import type { ApiErrorResponseType, ResponseDataInterface } from '@/types/_initTypes';
import Styles from '@/styles/dashboard/dashboard.module.sass';
import {
	Alert,
	Box,
	Button,
	Card,
	CardContent,
	Divider,
	IconButton,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Tooltip,
	Typography,
	useMediaQuery,
	useTheme,
} from '@mui/material';
import {
	Add as AddIcon,
	ArrowBack as ArrowBackIcon,
	Business as BusinessIcon,
	CreditCard as CreditCardIcon,
	Description as DescriptionIcon,
	Edit as EditIcon,
	Fingerprint as FingerprintIcon,
	LocationOn as LocationOnIcon,
	Notes as NotesIcon,
	PhotoCamera as PhotoCameraIcon,
	Receipt as ReceiptIcon,
	Refresh as RefreshIcon,
	Sell as SellIcon,
	ShoppingCart as ShoppingCartIcon,
	Star as StarIcon,
	Straighten as StraightenIcon,
	Warning as WarningIcon,
} from '@mui/icons-material';
import ArticlePackaging from './article-packaging';
import { useFormik, validateYupSchema, yupToFormErrors } from 'formik';
import { toFormikValidationSchema } from 'zod-formik-adapter';
import CustomTextInput from '@/components/formikElements/customTextInput/customTextInput';
import FormattedNumberInput from '@/components/formikElements/formattedNumberInput/formattedNumberInput';
import PrimaryLoadingButton from '@/components/htmlElements/buttons/primaryLoadingButton/primaryLoadingButton';
import ApiProgress from '@/components/formikElements/apiLoading/apiProgress/apiProgress';
import { customDropdownTheme, textInputTheme } from '@/utils/themes';
import { ARTICLES_LIST } from '@/utils/routes';
import { useRouter, useSearchParams } from 'next/navigation';
import type { DropDownType } from '@/types/accountTypes';
import { useLanguage, useToast } from '@/utils/hooks';
import {
	useAddArticleMutation,
	useEditArticleMutation,
	useGetArticleQuery,
	useGetCodeReferenceQuery,
} from '@/store/services/article';

import CustomAutoCompleteSelect from '@/components/formikElements/customAutoCompleteSelect/customAutoCompleteSelect';
import CustomDropDownSelect from '@/components/formikElements/customDropDownSelect/customDropDownSelect';
import type {
	ArticleSchemaType,
	ArticlesFormFormikContentProps as FormikContentProps,
	ArticlesFormProps as Props,
	SalePriceBasis,
} from '@/types/articleTypes';
import {
	useAddCategorieMutation,
	useAddEmplacementMutation,
	useAddMarqueMutation,
	useAddUniteMutation,
	useDeleteCategorieMutation,
	useDeleteEmplacementMutation,
	useDeleteMarqueMutation,
	useDeleteUniteMutation,
	useEditCategorieMutation,
	useEditEmplacementMutation,
	useEditMarqueMutation,
	useEditUniteMutation,
	useGetCategorieListQuery,
	useGetEmplacementListQuery,
	useGetMarqueListQuery,
	useGetUniteListQuery,
} from '@/store/services/parameter';
import { getArticleSchema, articlePackagingSchema } from '@/utils/formValidationSchemas';
import CustomSquareImageUploading from '@/components/formikElements/customSquareImageUploading/customSquareImageUploading';
import ApiAlert from '@/components/formikElements/apiLoading/apiAlert/apiAlert';
import ClientArticleWrapperForm from '@/components/pages/dashboard/shared/client-article-form/clientArticleWrapperForm';
import { useGetCompanyQuery } from '@/store/services/company';
import EntityCrudControls from '@/components/shared/entityCrudControls/entityCrudControls';

const inputTheme = textInputTheme();

export const ArticleFormContent: FC<FormikContentProps> = (props: FormikContentProps) => {
	const { token, company_id, id, onCreated, onCancel, logisticsOrderId } = props;
	const { onSuccess, onError } = useToast();
	const { t } = useLanguage();
	const isEditMode = id !== undefined;
	const theme = useTheme();
	const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
	const router = useRouter();
	const searchParams = useSearchParams();
	const returnUrl = logisticsArticleReturnUrl(searchParams.get('retour'), company_id);
	const {
		data: rawData,
		isLoading: isDataLoading,
		error: dataError,
	} = useGetArticleQuery({ id: id! }, { skip: !token || !isEditMode });
	const {
		data: generatedCodeData,
		isLoading: isCodeLoading,
		refetch: refetchCodeReference,
	} = useGetCodeReferenceQuery(
		{ company_id },
		{
			skip: !token || isEditMode,
		},
	);
	const { data: companyData, isFetching: isCompanyFetching } = useGetCompanyQuery({ id: company_id }, { skip: !token });
	const usesForeignCurrency = !isCompanyFetching && companyData?.uses_foreign_currency === true;
	const isNectarCompany = isNectarRaisonSociale(companyData?.raison_sociale);
	// Mutations
	const [addArticle, { isLoading: isAddLoading, error: addError }] = useAddArticleMutation();
	const [updateArticle, { isLoading: isUpdateLoading, error: updateError }] = useEditArticleMutation();
	// Categories
	const { data: categoriesData } = useGetCategorieListQuery({ company_id }, { skip: !token });
	const [addCategory] = useAddCategorieMutation();
	const [editCategory] = useEditCategorieMutation();
	const [deleteCategory] = useDeleteCategorieMutation();
	// Emplacements
	const { data: emplacementsData } = useGetEmplacementListQuery({ company_id }, { skip: !token });
	const [addEmplacement] = useAddEmplacementMutation();
	const [editEmplacement] = useEditEmplacementMutation();
	const [deleteEmplacement] = useDeleteEmplacementMutation();
	// Unites
	const { data: unitesData } = useGetUniteListQuery({ company_id }, { skip: !token });
	const [addUnite] = useAddUniteMutation();
	const [editUnite] = useEditUniteMutation();
	const [deleteUnite] = useDeleteUniteMutation();
	// Marques
	const { data: marquesData } = useGetMarqueListQuery({ company_id }, { skip: !token });
	const [addMarque] = useAddMarqueMutation();
	const [editMarque] = useEditMarqueMutation();
	const [deleteMarque] = useDeleteMarqueMutation();
	const [isPending, setIsPending] = useState(false);
	const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

	// Compute initial code_reference: use server-generated when adding, else from clientData
	const initialCodeReference = isEditMode ? (rawData?.reference ?? '') : (generatedCodeData?.reference ?? '');

	// Formik
	const initialValues: ArticleSchemaType = {
		type_article: rawData?.type_article?.toLowerCase() === 'service' ? 'Service' : 'Produit',
		reference: initialCodeReference,
		company: company_id,
		emplacement: rawData?.emplacement ?? null,
		marque: rawData?.marque ?? null,
		categorie: rawData?.categorie ?? null,
		unite: rawData?.unite ?? null,
		conditionnements: rawData?.conditionnements ?? [],
		designation: rawData?.designation ?? '',
		prix_achat: isNectarCompany ? 0 : (rawData?.prix_achat ?? 0),
		devise_prix_achat: isNectarCompany ? (rawData?.devise_prix_vente ?? 'MAD') : (rawData?.devise_prix_achat ?? 'MAD'),
		prix_vente:
			rawData?.prix_vente_base === 'TTC'
				? calculateSalePriceTTC(Number(rawData.prix_vente ?? 0), Number(rawData.tva ?? 20))
				: (rawData?.prix_vente ?? 0),
		prix_vente_base: rawData?.prix_vente_base ?? 'HT',
		devise_prix_vente: rawData?.devise_prix_vente ?? 'MAD',
		photo: rawData?.photo ?? '',
		photo_cropped: rawData?.photo ?? '',
		// default 20 unless backend gives another value
		tva: rawData?.tva ?? 20,
		stock_minimum: rawData?.stock_minimum ?? 0,
		remarque: rawData?.remarque ?? '',
		globalError: '',
	};
	// An imported item may still be awaiting its selling price. Only validate
	// and send the package list if the user left every other field untouched.
	const packagingOnly = (values: ArticleSchemaType) =>
		isEditMode &&
		!!values.unite &&
		values.type_article === 'Produit' &&
		JSON.stringify(values.conditionnements) !== JSON.stringify(initialValues.conditionnements) &&
		(Object.keys(values) as (keyof ArticleSchemaType)[]).every(
			(key) => key === 'conditionnements' || values[key] === initialValues[key],
		);
	const formik = useFormik<ArticleSchemaType>({
		initialValues,
		enableReinitialize: true,
		validateOnMount: true,
		validate: async (values) => {
			const schema = packagingOnly(values)
				? toFormikValidationSchema(articlePackagingSchema)
				: toFormikValidationSchema(getArticleSchema(companyData?.stock_management_enabled === true));
			try {
				await validateYupSchema(values, schema);
			} catch (error) {
				if (error instanceof Error && error.name === 'ValidationError') return yupToFormErrors(error);
				throw error;
			}
		},
		onSubmit: async (data, { setFieldError }) => {
			setHasAttemptedSubmit(true);
			setIsPending(true);
			// eslint-disable-next-line @typescript-eslint/no-unused-vars
			const { globalError, ...payload } = data;
			payload.conditionnements = (data.conditionnements ?? []).map(({ nom, quantite }) => ({
				nom: nom.trim(),
				quantite: quantite.trim().replace(',', '.'),
			}));
			payload.prix_achat = Number(payload.prix_achat ?? 0);
			// Persist the entry basis while keeping document and PDF prices in HT.
			payload.prix_vente = calculateSalePriceHT(
				Number(payload.prix_vente ?? 0),
				Number(payload.tva ?? 0),
				payload.prix_vente_base,
			);
			const submissionPayload = isNectarCompany
				? {
						...payload,
						prix_achat: 0,
						devise_prix_achat: payload.devise_prix_vente ?? 'MAD',
					}
				: payload;
			await runWithCleanup(
				async () => {
					try {
						if (isEditMode) {
							await updateArticle({
								data: packagingOnly(data) ? { conditionnements: payload.conditionnements } : submissionPayload,
								id: id!,
							}).unwrap();
							onSuccess(t.articles.updateSuccess);
						} else {
							const result = await addArticle({
								data: { ...submissionPayload, ...(logisticsOrderId ? { logistics_order: logisticsOrderId } : {}) },
							}).unwrap();
							if (onCreated) {
								onSuccess(t.articles.addSuccess);
								onCreated({
									...result,
									unite_name: result.unite_name ?? selectedUnite?.code ?? null,
									marque_name: result.marque_name ?? selectedMarque?.code ?? null,
									categorie_name: result.categorie_name ?? selectedCategorie?.code ?? null,
									emplacement_name: result.emplacement_name ?? selectedEmplacement?.code ?? null,
								});
								return;
							}
							if (returnUrl && result.id) {
								onSuccess(t.articles.addSuccess);
								router.replace(`${returnUrl}&article_id=${result.id}`);
								return;
							}
							onSuccess(t.articles.addSuccess);
						}
						if (!isEditMode) {
							router.replace(ARTICLES_LIST);
						}
					} catch (e) {
						if (!isEditMode) {
							onError(t.articles.addError);
						} else {
							onError(t.articles.updateError);
						}
						setFormikAutoErrors({ e, setFieldError });
					}
				},
				() => {
					setIsPending(false);
				},
			);
		},
	});

	// Error handling
	const error = isEditMode ? dataError || updateError : addError;
	const axiosError = error ? (error as ResponseDataInterface<ApiErrorResponseType>) : undefined;
	const priceBasis = formik.values.prix_vente_base ?? 'HT';
	const prixHTLabel = isNectarCompany
		? priceBasis === 'HT'
			? t.articles.colPrixHT
			: t.articles.colPrixTTC
		: t.articles.colPrixVente;
	const prixHT = calculateSalePriceHT(
		Number(formik.values.prix_vente ?? 0),
		Number(formik.values.tva ?? 0),
		priceBasis,
	);
	const prixTTC = calculateSalePriceTTC(prixHT, Number(formik.values.tva ?? 0));
	const prixTTCDevise = formik.values.devise_prix_vente ?? 'MAD';

	// Stable categoryItems
	const categorieItems: DropDownType[] = (categoriesData ?? []).map((c) => ({
		value: String(c.id),
		code: c.nom,
	}));

	// Derive selectedCategorie without local state or effects
	const selectedCategorie = (() => {
		const v = formik.values.categorie;
		if (!v || categorieItems.length === 0) return null;
		return categorieItems.find((c) => c.value === String(v)) ?? null;
	})() as DropDownType | null;

	// Emplacements
	const emplacementItems: DropDownType[] = (emplacementsData ?? []).map((e) => ({
		value: String(e.id),
		code: e.nom,
	}));

	const selectedEmplacement = (() => {
		const v = formik.values.emplacement;
		if (!v || emplacementItems.length === 0) return null;
		return emplacementItems.find((e) => e.value === String(v)) ?? null;
	})() as DropDownType | null;

	// Unités
	const uniteItems: DropDownType[] = (unitesData ?? []).map((u) => ({
		value: String(u.id),
		code: u.nom,
	}));

	const selectedUnite = (() => {
		const v = formik.values.unite;
		if (!v || uniteItems.length === 0) return null;
		return uniteItems.find((u) => u.value === String(v)) ?? null;
	})() as DropDownType | null;

	// Marques
	const marqueItems: DropDownType[] = (marquesData ?? []).map((m) => ({
		value: String(m.id),
		code: m.nom,
	}));

	const selectedMarque = (() => {
		const v = formik.values.marque;
		if (!v || marqueItems.length === 0) return null;
		return marqueItems.find((m) => m.value === String(v)) ?? null;
	})() as DropDownType | null;

	// Collect validation errors from Formik
	const fieldLabels = {
		reference: t.articles.colReference,
		designation: t.articles.colDesignation,
		prix_achat: isNectarCompany ? t.articles.colPrixTTC : t.articles.colPrixAchat,
		prix_vente: prixHTLabel,
		tva: t.articles.fieldTva,
		stock_minimum: 'Stock minimum',
		conditionnements: 'Conditionnements',
		categorie: t.articles.filterCategorie,
		emplacement: t.articles.filterEmplacement,
		unite: t.articles.filterUnite,
		marque: t.articles.filterMarque,
		remarque: t.articles.fieldRemarque,
		photo: t.articles.fieldPhoto,
		photo_cropped: t.articles.fieldPhotoCropped,
		globalError: t.articles.fieldPhotoCropped,
	} as Record<string, string>;

	const validationErrors = (() => {
		const errors: Record<string, string> = {};
		if (hasAttemptedSubmit) {
			Object.entries(formik.errors).forEach(([key, value]) => {
				if (key === 'conditionnements' && Array.isArray(value))
					errors[key] = 'Vérifiez les noms et les quantités des conditionnements.';
				if (key !== 'globalError' && typeof value === 'string') {
					errors[key] = value;
				}
			});
		}
		return errors;
	})();

	const hasValidationErrors = Object.keys(validationErrors).length > 0;

	const isLoading =
		isAddLoading || isUpdateLoading || isPending || (isEditMode && isDataLoading) || (!isEditMode && isCodeLoading);
	const shouldShowError = (axiosError?.status ?? 0) > 400 && !isLoading;

	return (
		<Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
			<Stack
				direction={isMobile ? 'column' : 'row'}
				spacing={2}
				sx={{
					pt: 2,
					justifyContent: 'space-between',
				}}
			>
				<Button
					variant="outlined"
					startIcon={<ArrowBackIcon />}
					onClick={() =>
						onCancel ? onCancel() : router.push(returnUrl ?? listReturnUrl(`${ARTICLES_LIST}?company_id=${company_id}`))
					}
					sx={{
						whiteSpace: 'nowrap',
						px: { xs: 1.5, sm: 2, md: 3 },
						py: { xs: 0.8, sm: 1, md: 1 },
						fontSize: { xs: '0.85rem', sm: '0.9rem', md: '1rem' },
					}}
				>
					{onCancel ? t.common.cancel : t.articles.backToList}
				</Button>
			</Stack>
			{hasValidationErrors && (
				<Alert severity="error" icon={<WarningIcon />} sx={{ mb: 2 }}>
					<Typography
						variant="subtitle2"
						sx={{
							fontWeight: 600,
						}}
					>
						{t.common.validationErrors}
					</Typography>
					<ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
						{Object.entries(validationErrors).map(([key, error]) => (
							<li key={key}>
								<Typography variant="body2">
									{getLabelForKey(fieldLabels, key)} : {error}
								</Typography>
							</li>
						))}
					</ul>
				</Alert>
			)}
			{formik.errors.globalError && <span className={Styles.errorMessage}>{formik.errors.globalError}</span>}
			{isLoading ? (
				<ApiProgress backdropColor="#FFFFFF" circularColor="#0D070B" />
			) : shouldShowError ? (
				<ApiAlert errorDetails={axiosError?.data.details} />
			) : (
				<form onSubmit={formik.handleSubmit} noValidate>
					<Stack spacing={3}>
						{/* Profile Picture Card */}
						<Card elevation={2} sx={{ borderRadius: 2 }}>
							<CardContent sx={{ p: 3 }}>
								<Stack
									direction="row"
									spacing={2}
									sx={{
										alignItems: 'center',
										mb: 2,
									}}
								>
									<PhotoCameraIcon color="primary" />
									<Typography
										variant="h6"
										sx={{
											fontWeight: 700,
										}}
									>
										{t.articles.photoSection}
									</Typography>
								</Stack>
								<Divider sx={{ mb: 3 }} />
								<Box sx={{ display: 'flex', justifyContent: 'center' }}>
									<CustomSquareImageUploading
										image={formik.values.photo}
										croppedImage={formik.values.photo_cropped}
										onChange={(img) => void formik.setFieldValue('photo', img)}
										onCrop={(cropped) => void formik.setFieldValue('photo_cropped', cropped)}
									/>
								</Box>
							</CardContent>
						</Card>
						{/* Identité de l'article */}
						<Card elevation={2} sx={{ borderRadius: 2 }}>
							<CardContent sx={{ p: 3 }}>
								<Stack
									direction="row"
									spacing={2}
									sx={{
										alignItems: 'center',
										mb: 2,
									}}
								>
									<DescriptionIcon color="primary" />
									<Typography
										variant="h6"
										sx={{
											fontWeight: 700,
										}}
									>
										{t.articles.identitySection}
									</Typography>
								</Stack>
								<Divider sx={{ mb: 3 }} />
								<ToggleButtonGroup
									value={formik.values.type_article}
									exclusive
									onChange={(_, val) => {
										if (val) {
											void formik.setValues((previous) => ({
												...previous,
												type_article: val,
												conditionnements: val === 'Service' ? [] : previous.conditionnements,
											}));
											formik.setErrors({});
										}
									}}
									sx={{ mb: 2 }}
								>
									<ToggleButton value="Produit">{t.articles.typeProduit}</ToggleButton>
									<ToggleButton value="Service">{t.articles.typeService}</ToggleButton>
								</ToggleButtonGroup>
								<Stack spacing={2.5}>
									<Stack
										direction="row"
										spacing={1}
										sx={{
											alignItems: 'flex-start',
										}}
									>
										<CustomTextInput
											id="reference"
											type="text"
											label={`${t.articles.colReference} *`}
											value={formik.values.reference}
											onChange={formik.handleChange('reference')}
											onBlur={formik.handleBlur('reference')}
											error={formik.touched.reference && Boolean(formik.errors.reference)}
											helperText={formik.touched.reference ? formik.errors.reference : ''}
											fullWidth
											size="small"
											theme={inputTheme}
											startIcon={<FingerprintIcon fontSize="small" />}
										/>
										{!isEditMode && (
											<Tooltip title={t.articles.resetReference}>
												<IconButton
													size="large"
													color="primary"
													onClick={async () => {
														const result = (await refetchCodeReference()) as { data?: { reference: string } };
														if (result?.data?.reference) {
															await formik.setFieldValue('reference', result.data.reference);
														}
													}}
													sx={{ mt: 1 }}
												>
													<RefreshIcon fontSize="small" />
												</IconButton>
											</Tooltip>
										)}
									</Stack>
									<CustomTextInput
										id="designation"
										type="textarea"
										minRows={3}
										label={`${t.articles.colDesignation} *`}
										value={formik.values.designation ?? ''}
										onChange={formik.handleChange('designation')}
										onBlur={formik.handleBlur('designation')}
										error={formik.touched.designation && Boolean(formik.errors.designation)}
										helperText={formik.touched.designation ? formik.errors.designation : ''}
										fullWidth
										size="small"
										theme={inputTheme}
										startIcon={<DescriptionIcon fontSize="small" />}
									/>
									{formik.values.type_article === 'Produit' && companyData?.stock_management_enabled && (
										<FormattedNumberInput
											id="stock_minimum"
											type="text"
											label="Stock minimum"
											value={formik.values.stock_minimum ?? 0}
											onChange={(e: ChangeEvent<HTMLInputElement>) => {
												const parsed = parseNumber(e.target.value);
												if (parsed !== null && parsed >= 0) void formik.setFieldValue('stock_minimum', parsed);
											}}
											onBlur={formik.handleBlur('stock_minimum')}
											error={formik.touched.stock_minimum && Boolean(formik.errors.stock_minimum)}
											helperText={
												formik.touched.stock_minimum ? formik.errors.stock_minimum : '0 désactive les alertes'
											}
											fullWidth={false}
											size="small"
											theme={inputTheme}
											startIcon={<WarningIcon fontSize="small" />}
											decimals={3}
										/>
									)}
								</Stack>
							</CardContent>
						</Card>
						{/* {t.articles.pricesSection} */}
						<Card elevation={2} sx={{ borderRadius: 2 }}>
							<CardContent sx={{ p: 3 }}>
								<Stack
									direction="row"
									spacing={2}
									sx={{
										alignItems: 'center',
										mb: 2,
									}}
								>
									<CreditCardIcon color="primary" />
									<Typography
										variant="h6"
										sx={{
											fontWeight: 700,
										}}
									>
										{t.articles.pricesSection}
									</Typography>
								</Stack>
								<Divider sx={{ mb: 3 }} />
								<Stack spacing={2.5}>
									{!isNectarCompany && (
										<Stack
											direction="row"
											spacing={1}
											sx={{
												alignItems: 'flex-start',
											}}
										>
											<FormattedNumberInput
												id="prix_achat"
												type="text"
												label={t.articles.colPrixAchat}
												value={formik.values.prix_achat ?? ''}
												onChange={(e: ChangeEvent<HTMLInputElement>) => {
													const raw = (e.target as HTMLInputElement).value;
													const parsed = parseNumber(raw);
													if (parsed !== null && parsed < 0) return;
													void formik.setFieldValue('prix_achat', parsed === null ? raw : parsed);
												}}
												onBlur={formik.handleBlur('prix_achat')}
												error={formik.touched.prix_achat && Boolean(formik.errors.prix_achat)}
												helperText={formik.touched.prix_achat ? formik.errors.prix_achat : ''}
												fullWidth={true}
												size="small"
												theme={inputTheme}
												startIcon={<ShoppingCartIcon fontSize="small" />}
												decimals={2}
											/>
											<CustomDropDownSelect
												id="devise_prix_achat"
												size="small"
												label={t.common.devise}
												items={['MAD', 'EUR', 'USD']}
												value={formik.values.devise_prix_achat ?? 'MAD'}
												onChange={(e) => void formik.setFieldValue('devise_prix_achat', e.target.value)}
												theme={customDropdownTheme()}
											/>
										</Stack>
									)}
									<Stack
										direction="row"
										spacing={1}
										sx={{
											alignItems: 'flex-start',
										}}
									>
										<FormattedNumberInput
											id="prix_vente"
											type="text"
											label={`${prixHTLabel} *`}
											value={formik.values.prix_vente ?? ''}
											onChange={(e: ChangeEvent<HTMLInputElement>) => {
												const raw = (e.target as HTMLInputElement).value;
												const parsed = parseNumber(raw);
												if (parsed !== null && parsed < 0) return;
												void formik.setFieldValue('prix_vente', parsed === null ? raw : parsed);
											}}
											onBlur={formik.handleBlur('prix_vente')}
											error={formik.touched.prix_vente && Boolean(formik.errors.prix_vente)}
											helperText={formik.touched.prix_vente ? formik.errors.prix_vente : ''}
											fullWidth={true}
											size="small"
											theme={inputTheme}
											startIcon={<SellIcon fontSize="small" />}
											decimals={2}
										/>
										{usesForeignCurrency && (
											<CustomDropDownSelect
												id="devise_prix_vente"
												size="small"
												label={t.common.devise}
												items={['MAD', 'EUR', 'USD']}
												value={formik.values.devise_prix_vente ?? 'MAD'}
												onChange={(e) => void formik.setFieldValue('devise_prix_vente', e.target.value)}
												theme={customDropdownTheme()}
											/>
										)}
									</Stack>
									<CustomDropDownSelect
										id="prix_vente_base"
										size="small"
										label={t.articles.fieldPrixVenteBase}
										items={['HT', 'TTC']}
										value={priceBasis}
										onChange={(e) => void formik.setFieldValue('prix_vente_base', e.target.value as SalePriceBasis)}
										theme={customDropdownTheme()}
									/>
									{!isNectarCompany && (
										<Typography variant="body2" color="text.secondary" role="status">
											{t.articles.colPrixHT} : {formatNumberWithSpaces(prixHT, 2)} {prixTTCDevise}
											{' · '}
											{t.articles.colPrixTTC} : {formatNumberWithSpaces(prixTTC, 2)} {prixTTCDevise}
										</Typography>
									)}
									{isNectarCompany && (
										<CustomTextInput
											id={priceBasis === 'HT' ? 'prix_ttc' : 'prix_ht'}
											type="text"
											label={priceBasis === 'HT' ? t.articles.colPrixTTC : t.articles.colPrixHT}
											value={`${formatNumberWithSpaces(priceBasis === 'HT' ? prixTTC : prixHT, 2)} ${prixTTCDevise}`}
											onChange={() => undefined}
											fullWidth={true}
											size="small"
											theme={inputTheme}
											startIcon={<ShoppingCartIcon fontSize="small" />}
											disabled
										/>
									)}
									<CustomTextInput
										id="tva"
										type="text"
										label={t.articles.fieldTva}
										value={String(formik.values.tva) ?? ''}
										onChange={(e: ChangeEvent<HTMLInputElement>) => {
											const raw = (e.target as HTMLInputElement).value;
											const parsed = parseNumber(raw);
											if (parsed !== null && parsed < 0) return;
											void formik.setFieldValue('tva', parsed === null ? raw : parsed);
										}}
										onBlur={formik.handleBlur('tva')}
										error={formik.touched.tva && Boolean(formik.errors.tva)}
										helperText={formik.touched.tva ? formik.errors.tva : ''}
										fullWidth={false}
										size="small"
										theme={inputTheme}
										startIcon={<ReceiptIcon fontSize="small" />}
										slotProps={{
											input: {
												inputProps: { min: 0 },
											},
										}}
									/>
								</Stack>
							</CardContent>
						</Card>
						{/* Classification */}
						<Card elevation={2} sx={{ borderRadius: 2 }}>
							<CardContent sx={{ p: 3 }}>
								<Stack
									direction="row"
									spacing={2}
									sx={{
										alignItems: 'center',
										mb: 2,
									}}
								>
									<BusinessIcon color="primary" />
									<Typography
										variant="h6"
										sx={{
											fontWeight: 700,
										}}
									>
										{t.articles.classificationSection}
									</Typography>
								</Stack>
								<Divider sx={{ mb: 3 }} />
								<Stack spacing={2.5}>
									<CustomAutoCompleteSelect
										id="categorie"
										size="small"
										noOptionsText={t.articles.noCategorie}
										label={t.articles.filterCategorie}
										items={categorieItems}
										theme={theme}
										value={selectedCategorie}
										fullWidth
										onChange={(_, newVal) => {
											void formik.setFieldValue('categorie', newVal ? Number(newVal.value) : null);
										}}
										onBlur={formik.handleBlur('categorie')}
										error={formik.touched.categorie && Boolean(formik.errors.categorie)}
										helperText={formik.touched.categorie ? formik.errors.categorie : ''}
										startIcon={<BusinessIcon fontSize="small" />}
										endIcon={
											<EntityCrudControls
												label={t.articles.fieldCategorie.toLowerCase()}
												icon={<BusinessIcon fontSize="small" />}
												inputTheme={inputTheme}
												selectedItem={selectedCategorie}
												addEntity={(args) => addCategory({ data: { ...args.data, company: company_id } })}
												editEntity={({ id: entityId, data }) =>
													editCategory({ id: entityId, data: { ...data, company: company_id } })
												}
												deleteEntity={({ id: entityId }) => deleteCategory({ id: entityId })}
												onAddSuccess={(newId) => {
													void formik.setFieldValue('categorie', newId);
												}}
												onDeleteSuccess={() => {
													void formik.setFieldValue('categorie', null);
												}}
											/>
										}
									/>
									<CustomAutoCompleteSelect
										id="emplacement"
										size="small"
										noOptionsText={t.articles.noEmplacement}
										label={t.articles.filterEmplacement}
										required={
											companyData?.stock_management_enabled === true && formik.values.type_article === 'Produit'
										}
										items={emplacementItems}
										theme={theme}
										value={selectedEmplacement}
										fullWidth
										onChange={(_, newVal) => {
											void formik.setFieldValue('emplacement', newVal ? Number(newVal.value) : null);
										}}
										onBlur={formik.handleBlur('emplacement')}
										error={formik.touched.emplacement && Boolean(formik.errors.emplacement)}
										helperText={formik.touched.emplacement ? formik.errors.emplacement : ''}
										startIcon={<LocationOnIcon fontSize="small" />}
										endIcon={
											<EntityCrudControls
												label={t.articles.fieldEmplacement.toLowerCase()}
												icon={<LocationOnIcon fontSize="small" />}
												inputTheme={inputTheme}
												selectedItem={selectedEmplacement}
												addEntity={(args) => addEmplacement({ data: { ...args.data, company: company_id } })}
												editEntity={({ id: entityId, data }) =>
													editEmplacement({ id: entityId, data: { ...data, company: company_id } })
												}
												deleteEntity={({ id: entityId }) => deleteEmplacement({ id: entityId })}
												onAddSuccess={(newId) => {
													void formik.setFieldValue('emplacement', newId);
												}}
												onDeleteSuccess={() => {
													void formik.setFieldValue('emplacement', null);
												}}
											/>
										}
									/>
									<CustomAutoCompleteSelect
										id="unite"
										size="small"
										noOptionsText={t.articles.noUnite}
										label={t.articles.filterUnite}
										items={uniteItems}
										theme={theme}
										value={selectedUnite}
										fullWidth
										onChange={(_, newVal) => {
											void formik.setFieldValue('unite', newVal ? Number(newVal.value) : null);
										}}
										onBlur={formik.handleBlur('unite')}
										error={formik.touched.unite && Boolean(formik.errors.unite)}
										helperText={formik.touched.unite ? formik.errors.unite : ''}
										startIcon={<StraightenIcon fontSize="small" />}
										endIcon={
											<EntityCrudControls
												label={t.articles.fieldUnite.toLowerCase()}
												icon={<StraightenIcon fontSize="small" />}
												inputTheme={inputTheme}
												selectedItem={selectedUnite}
												addEntity={(args) => addUnite({ data: { ...args.data, company: company_id } })}
												editEntity={({ id: entityId, data }) =>
													editUnite({ id: entityId, data: { ...data, company: company_id } })
												}
												deleteEntity={({ id: entityId }) => deleteUnite({ id: entityId })}
												onAddSuccess={(newId) => {
													void formik.setFieldValue('unite', newId);
												}}
												onDeleteSuccess={() => {
													void formik.setFieldValue('unite', null);
												}}
											/>
										}
									/>
									<CustomAutoCompleteSelect
										id="marque"
										required
										size="small"
										noOptionsText={t.articles.noMarque}
										label={t.articles.filterMarque}
										items={marqueItems}
										theme={theme}
										value={selectedMarque}
										fullWidth
										onChange={(_, newVal) => {
											void formik.setFieldValue('marque', newVal ? Number(newVal.value) : null);
										}}
										onBlur={formik.handleBlur('marque')}
										error={formik.touched.marque && Boolean(formik.errors.marque)}
										helperText={formik.touched.marque ? formik.errors.marque : ''}
										startIcon={<StarIcon fontSize="small" />}
										endIcon={
											<EntityCrudControls
												label={t.articles.fieldMarque.toLowerCase()}
												icon={<StarIcon fontSize="small" />}
												inputTheme={inputTheme}
												selectedItem={selectedMarque}
												addEntity={(args) => addMarque({ data: { ...args.data, company: company_id } })}
												editEntity={({ id: entityId, data }) =>
													editMarque({ id: entityId, data: { ...data, company: company_id } })
												}
												deleteEntity={({ id: entityId }) => deleteMarque({ id: entityId })}
												onAddSuccess={(newId) => {
													void formik.setFieldValue('marque', newId);
												}}
												onDeleteSuccess={() => {
													void formik.setFieldValue('marque', null);
												}}
											/>
										}
									/>
									{formik.values.type_article === 'Produit' && (
										<ArticlePackaging formik={formik} unit={selectedUnite?.code} />
									)}
								</Stack>
							</CardContent>
						</Card>
						{/* Remarque */}
						<Card elevation={2} sx={{ borderRadius: 2 }}>
							<CardContent sx={{ p: 3 }}>
								<Stack
									direction="row"
									spacing={2}
									sx={{
										alignItems: 'center',
										mb: 2,
									}}
								>
									<NotesIcon color="primary" />
									<Typography
										variant="h6"
										sx={{
											fontWeight: 700,
										}}
									>
										{t.articles.remarkSection}
									</Typography>
								</Stack>
								<Divider sx={{ mb: { xs: 1.5, md: 2 } }} />
								<Stack spacing={2.5}>
									<CustomTextInput
										id="remarque"
										type="textarea"
										label={t.articles.fieldRemarque}
										value={formik.values.remarque ?? ''}
										onChange={formik.handleChange('remarque')}
										onBlur={formik.handleBlur('remarque')}
										error={formik.touched.remarque && Boolean(formik.errors.remarque)}
										helperText={formik.touched.remarque ? formik.errors.remarque : ''}
										fullWidth
										size="small"
										theme={inputTheme}
										startIcon={<NotesIcon fontSize="small" />}
									/>
								</Stack>
							</CardContent>
						</Card>
						{/* Submit Button */}
						<Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2 }}>
							<PrimaryLoadingButton
								buttonText={isEditMode ? t.common.update : t.articles.addTitle}
								active={!isPending}
								type="submit"
								loading={isPending}
								startIcon={isEditMode ? <EditIcon /> : <AddIcon />}
								onClick={(e: MouseEvent<HTMLButtonElement>) => {
									setHasAttemptedSubmit(true);
									if (!formik.isValid) {
										e.preventDefault();
										formik.handleSubmit();
										onError(t.common.correctErrors);
										window.scrollTo({ top: 0, behavior: 'smooth' });
									}
								}}
								cssClass={`${Styles.maxWidth} ${Styles.mobileButton} ${Styles.submitButton}`}
							/>
						</Box>
					</Stack>
				</form>
			)}
		</Stack>
	);
};

const ArticlesForm: FC<Props> = (props) => (
	<ClientArticleWrapperForm {...props} entityName="article" FormikComponent={ArticleFormContent} />
);

export default ArticlesForm;
