'use client';

import { Stack } from '@mui/material';
import { CheckCircle } from '@mui/icons-material';
import { useFormik } from 'formik';
import { toFormikValidationSchema } from 'zod-formik-adapter';

import PrimaryLoadingButton from '@/components/htmlElements/buttons/primaryLoadingButton/primaryLoadingButton';
import { creditOpeningSchema } from '@/utils/formValidationSchemas';
import { LogistiqueDocumentsFormCard } from './logistique-documents-card';

export default function CreditOpeningForm({
	busy,
	onRegister,
}: {
	busy: boolean;
	onRegister: (data: FormData) => Promise<boolean>;
}) {
	const form = useFormik<{ accuse_ouverture_file: File | null }>({
		initialValues: { accuse_ouverture_file: null },
		validationSchema: toFormikValidationSchema(creditOpeningSchema),
		onSubmit: async ({ accuse_ouverture_file }) => {
			if (!accuse_ouverture_file) return;
			const data = new FormData();
			data.append('action', 'enregistrer_ouverture_credit');
			data.append('accuse_ouverture_file', accuse_ouverture_file);
			await onRegister(data);
		},
	});
	return (
		<Stack component="form" spacing={2} useFlexGap onSubmit={form.handleSubmit} noValidate>
			<LogistiqueDocumentsFormCard
				title="Accusé d’ouverture obligatoire"
				items={[
					{
						field: 'justificatifs_file',
						label: 'Accusé d’ouverture *',
						file: form.values.accuse_ouverture_file,
						error: form.submitCount ? form.errors.accuse_ouverture_file : undefined,
					},
				]}
				selectedField="justificatifs_file"
				onSelectedFieldChangeAction={() => undefined}
				onFileChangeAction={(_, file) => void form.setFieldValue('accuse_ouverture_file', file)}
				onClearFileAction={() => void form.setFieldValue('accuse_ouverture_file', null)}
				isLoading={busy}
			/>
			<PrimaryLoadingButton
				buttonText="Enregistrer l’ouverture"
				aria-label="Enregistrer l’ouverture du crédit documentaire"
				size="small"
				startIcon={<CheckCircle />}
				type="submit"
				active={!busy}
				loading={form.isSubmitting}
			/>
		</Stack>
	);
}
