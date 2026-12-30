'use client';

import CustomTextInput from '@/components/formikElements/customTextInput/customTextInput';
import { textInputTheme } from '@/utils/themes';
import { Notes, Title } from '@mui/icons-material';
import { Card, CardContent, Divider, Stack, Typography } from '@mui/material';
import type { ChangeEventHandler, FocusEventHandler } from 'react';

const inputTheme = textInputTheme();

type Props = {
	field: 'titre' | 'remarque';
	label: string;
	value: string;
	onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
	onBlur: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>;
	error?: string;
	disabled?: boolean;
	maxLength?: number;
};

export default function DocumentTextCard({ field, label, value, onChange, onBlur, error, disabled, maxLength }: Props) {
	const Icon = field === 'titre' ? Title : Notes;
	return (
		<Card elevation={2} sx={{ borderRadius: 2 }}>
			<CardContent sx={{ p: 3 }}>
				<Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
					<Icon color="primary" />
					<Typography variant="h6" sx={{ fontWeight: 700 }}>
						{label}
					</Typography>
				</Stack>
				<Divider sx={{ mb: { xs: 1.5, md: 2 } }} />
				<CustomTextInput
					id={field}
					type="textarea"
					label={label}
					value={value}
					onChange={onChange}
					onBlur={onBlur}
					error={Boolean(error)}
					helperText={error}
					disabled={disabled}
					maxLength={maxLength}
					fullWidth
					size="small"
					theme={inputTheme}
					startIcon={<Icon fontSize="small" color="action" />}
				/>
			</CardContent>
		</Card>
	);
}
