import { fireEvent, render, screen } from '@testing-library/react';
import { translations } from '@/translations';
import DocumentTextCard from './documentTextCard';

const assistText = jest.fn();

jest.mock('@/store/services/aiAssistant', () => ({
	useAssistTextMutation: () => [assistText, { isLoading: false }],
}));
jest.mock('@/utils/hooks', () => ({
	useLanguage: () => ({ t: jest.requireActual('@/translations').translations.fr }),
	useToast: () => ({ onSuccess: jest.fn(), onError: jest.fn() }),
}));

it('edits the title with the same three writing actions as the remark', async () => {
	const env = jest.replaceProperty(process, 'env', { ...process.env, NEXT_PUBLIC_AI_ASSISTANT_ENABLED: 'true' });
	try {
		const { aiAssistant: labels } = translations.fr;
		const onChange = jest.fn();
		assistText.mockReturnValue({
			unwrap: () => Promise.resolve({ original_text: 'Travau de pose', suggested_text: 'Travaux de pose' }),
		});
		render(
			<DocumentTextCard field="titre" label="Titre" value="Travau de pose" onChange={onChange} onBlur={jest.fn()} />,
		);
		expect(screen.getByRole('textbox', { name: 'Titre' })).toHaveValue('Travau de pose');
		expect(screen.getByRole('button', { name: labels.translate })).toBeEnabled();
		expect(screen.getByRole('button', { name: labels.professionalize })).toBeEnabled();
		fireEvent.click(screen.getByRole('button', { name: labels.fixGrammar }));
		expect(assistText).toHaveBeenCalledWith(expect.objectContaining({ action: 'fix_grammar', text: 'Travau de pose' }));
		fireEvent.click(await screen.findByRole('button', { name: labels.useSuggestion }));
		expect(onChange).toHaveBeenCalledWith(
			expect.objectContaining({ target: { id: 'titre', name: 'titre', value: 'Travaux de pose' } }),
		);
	} finally {
		env.restore();
	}
});
