import { render, screen, fireEvent } from '@testing-library/react';
import { useFormik } from 'formik';
import type { ArticleSchemaType } from '@/types/articleTypes';
import { packagingSchema } from '@/utils/formValidationSchemas';
import ArticlePackaging from './article-packaging';

function Form() {
	const formik = useFormik<ArticleSchemaType>({
		initialValues: { conditionnements: [{ nom: 'Carton', quantite: '5.120' }] } as ArticleSchemaType,
		onSubmit: jest.fn(),
	});
	return (
		<>
			<ArticlePackaging formik={formik} unit="m²" />
			<output data-testid="items">{JSON.stringify(formik.values.conditionnements)}</output>
		</>
	);
}
it('shows a separate card and keeps examples out of form data', () => {
	render(<Form />);
	const heading = screen.getByRole('heading', { name: 'Conditionnements' });
	expect(heading.closest('.MuiCard-root')).toContainElement(
		screen.getByRole('button', { name: 'Ajouter un conditionnement' }),
	);
	fireEvent.click(screen.getByRole('button', { name: 'Supprimer le conditionnement Carton' }));
	expect(screen.getByText(/Sans conditionnement/)).toBeVisible();
	fireEvent.click(screen.getByRole('button', { name: 'Ajouter un conditionnement' }));
	expect(screen.getByPlaceholderText(/Ex. carton/i)).toHaveValue('');
	expect(screen.getByPlaceholderText('Ex. 5,12')).toHaveValue('');
	expect(JSON.parse(screen.getByTestId('items').textContent!)).toEqual([{ nom: '', quantite: '' }]);
});
it('adds, reorders and removes packages, keeping one default', () => {
	render(<Form />);
	const items = () => JSON.parse(screen.getByTestId('items').textContent!);
	fireEvent.click(screen.getByRole('button', { name: 'Ajouter un conditionnement' }));
	fireEvent.change(screen.getAllByLabelText('Nom')[1], { target: { value: 'Palette' } });
	fireEvent.change(screen.getAllByLabelText('Quantité par colis (m²)')[1], { target: { value: '51,2' } });
	fireEvent.click(screen.getByRole('radio', { name: 'Par défaut Palette' }));
	expect(items()[0]).toEqual({ nom: 'Palette', quantite: '51.2' });
	expect(packagingSchema.safeParse(items()).success).toBe(true);
	fireEvent.click(screen.getByRole('button', { name: 'Supprimer le conditionnement Palette' }));
	expect(screen.getByRole('radio', { name: 'Par défaut Carton' })).toBeChecked();
	fireEvent.click(screen.getByRole('button', { name: 'Supprimer le conditionnement Carton' }));
	expect(items()).toEqual([]);
});
it('rejects invalid sizes and ambiguous labels', () => {
	for (const quantite of ['0', '-2', '1.2345', '', '10000000'])
		expect(packagingSchema.safeParse([{ nom: 'Carton', quantite }]).success).toBe(false);
	expect(
		packagingSchema.safeParse([
			{ nom: 'Carton', quantite: '5.12' },
			{ nom: ' carton ', quantite: '10' },
		]).success,
	).toBe(false);
});
