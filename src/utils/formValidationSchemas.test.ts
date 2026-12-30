import { prepareDataForValidation } from 'formik';
import { toFormikValidationSchema } from 'zod-formik-adapter';
import {
	creditOpeningSchema,
	getSupplierPurchaseSchema,
	logistiqueSupplierSchema,
	loginSchema,
	emailSchema,
	passwordResetConfirmationSchema,
	passwordResetCodeSchema,
	profilSchema,
	changePasswordSchema,
	companySchema,
	userSchema,
	clientSchema,
	articleSchema,
	getArticleSchema,
	deviSchema,
	devisLivraisonFactureLineSchema,
	deviAddSchema,
	factureClientProformaSchema,
	factureClientProformaAddSchema,
	factureProformaSchema,
	factureProformaAddSchema,
	bonDeLivraisonSchema,
	bonDeLivraisonAddSchema,
	reglementSchema,
	monthlyObjectivesSchema,
	stockAdjustmentSchema,
} from '@/utils/formValidationSchemas';
import type {
	PurchaseFormMode,
	PurchaseFormValues,
	SupplierPurchaseSchemaContext,
} from '@/types/supplierPurchaseTypes';

import { fr } from '@/translations/fr';

describe('Zod Schema Validation', () => {
	describe('stockAdjustmentSchema', () => {
		const adjustment = { article: 1, emplacement: 2, quantity: '1,25', reason: 'Incident au dépôt' };

		it.each(['theft', 'breakage', 'loss', 'customs_hold', 'other_out', 'adjustment', 'opening'])(
			'accepts %s',
			(movement_type) => {
				expect(stockAdjustmentSchema.parse({ ...adjustment, movement_type }).quantity).toBe(1.25);
			},
		);

		it.each([
			{ movement_type: 'delivery' },
			{ movement_type: 'loss', quantity: 0 },
			{ movement_type: 'theft', reason: '' },
		])('rejects invalid movements %j', (fields) => {
			expect(stockAdjustmentSchema.safeParse({ ...adjustment, ...fields }).success).toBe(false);
		});
	});

	// ✅ loginSchema
	describe('loginSchema', () => {
		it('validates correct input', () => {
			expect(() => loginSchema.parse({ email: 'test@example.com', password: 'password123' })).not.toThrow();
		});
		it('fails with missing password', () => {
			expect(() => loginSchema.parse({ email: 'test@example.com' })).toThrow();
		});
		it('fails with invalid email format', () => {
			expect(() => loginSchema.parse({ email: 'bad-email', password: 'password123' })).toThrow();
		});
	});

	// ✅ emailSchema
	describe('emailSchema', () => {
		it('validates correct email', () => {
			expect(() => emailSchema.parse({ email: 'user@example.com' })).not.toThrow();
		});
		it('fails with invalid email', () => {
			expect(() => emailSchema.parse({ email: 'not-an-email' })).toThrow();
		});
		it('fails with missing email', () => {
			expect(() => emailSchema.parse({})).toThrow();
		});
	});

	// ✅ passwordResetConfirmationSchema
	describe('passwordResetConfirmationSchema', () => {
		it('validates matching passwords', () => {
			expect(() =>
				passwordResetConfirmationSchema.parse({
					new_password: 'securePass123',
					new_password2: 'securePass123',
				}),
			).not.toThrow();
		});
		it('fails with short password', () => {
			expect(() =>
				passwordResetConfirmationSchema.parse({
					new_password: '123',
					new_password2: '123',
				}),
			).toThrow();
		});
		it('accepts different new_password values (no match enforcement)', () => {
			expect(() =>
				passwordResetConfirmationSchema.parse({
					new_password: 'securePass123',
					new_password2: 'differentPass',
				}),
			).not.toThrow();
		});
	});

	// ✅ passwordResetCodeSchema
	describe('passwordResetCodeSchema', () => {
		it('validates 6 digits', () => {
			expect(() =>
				passwordResetCodeSchema.parse({ one: '1', two: '2', three: '3', four: '4', five: '5', six: '6' }),
			).not.toThrow();
		});
		it('fails with non-digit input', () => {
			expect(() =>
				passwordResetCodeSchema.parse({ one: 'a', two: '2', three: '3', four: '4', five: '5', six: '6' }),
			).toThrow();
		});
		it('fails with missing digit', () => {
			expect(() => passwordResetCodeSchema.parse({ one: '1', two: '2', three: '3', four: '4', five: '5' })).toThrow();
		});
	});

	// ✅ profilSchema
	describe('profilSchema', () => {
		it('validates minimal profile', () => {
			expect(() => profilSchema.parse({ first_name: 'Al', last_name: 'User' })).not.toThrow();
		});
		it('fails with short first name', () => {
			expect(() => profilSchema.parse({ first_name: 'A', last_name: 'User' })).toThrow();
		});
		it('fails with missing last name', () => {
			expect(() => profilSchema.parse({ first_name: 'Al' })).toThrow();
		});
	});

	// ✅ changePasswordSchema
	describe('changePasswordSchema', () => {
		it('validates all password fields', () => {
			expect(() =>
				changePasswordSchema.parse({
					old_password: 'oldPass123',
					new_password: 'newPass123',
					new_password2: 'newPass123',
				}),
			).not.toThrow();
		});
		it('fails with empty new password', () => {
			expect(() =>
				changePasswordSchema.parse({
					old_password: 'oldPass123',
					new_password: '',
					new_password2: '',
				}),
			).toThrow();
		});
	});

	// ✅ companySchema
	describe('companySchema', () => {
		it('validates required fields only', () => {
			expect(() =>
				companySchema.parse({ raison_sociale: 'My Company', ICE: '123456', nbr_employe: '10' }),
			).not.toThrow();
		});
		it('fails with missing ICE', () => {
			expect(() => companySchema.parse({ raison_sociale: 'My Company', nbr_employe: '10' })).toThrow();
		});
		it('fails with missing raison_sociale', () => {
			expect(() => companySchema.parse({ ICE: '123456', nbr_employe: '10' })).toThrow();
		});
	});

	// ✅ userSchema
	describe('userSchema', () => {
		it('validates required fields', () => {
			expect(() =>
				userSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					email: 'al@example.com',
					gender: 'M',
					is_active: true,
					is_staff: false,
				}),
			).not.toThrow();
		});
		it('fails with invalid email', () => {
			expect(() =>
				userSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					email: 'invalid-email',
					gender: 'M',
					is_active: true,
					is_staff: false,
				}),
			).toThrow();
		});
	});

	// ✅ clientSchema
	describe('clientSchema', () => {
		describe('PM', () => {
			it('validates required PM fields', () => {
				expect(() =>
					clientSchema.parse({
						code_client: 'CL001',
						client_type: 'PM',
						company: 1,
						raison_sociale: 'Client Co',
						email: 'client@example.com',
						ville: 5,
						ICE: 'ICE123',
						registre_de_commerce: 'RC123',
						delai_de_paiement: 30,
					}),
				).not.toThrow();
			});
			it('fails when PM required fields are missing', () => {
				expect(() =>
					clientSchema.parse({
						code_client: 'CL001',
						client_type: 'PM',
						company: 1,
						raison_sociale: 'Client Co',
						email: 'client@example.com',
					}),
				).toThrow();
			});
		});
		describe('PP', () => {
			it('validates required PP fields', () => {
				expect(() =>
					clientSchema.parse({
						code_client: 'CL002',
						client_type: 'PP',
						company: 2,
						email: 'pp@example.com',
						nom: 'ClientNom',
						prenom: 'ClientPrenom',
						adresse: '123 Rue',
						tel: '0600000000',
						delai_de_paiement: 30,
						ville: 7,
					}),
				).not.toThrow();
			});
			it('fails with missing PP identity', () => {
				expect(() =>
					clientSchema.parse({
						code_client: 'CL003',
						client_type: 'PP',
						company: 3,
						email: 'pp2@example.com',
					}),
				).toThrow();
			});
		});
	});

	// ✅ articleSchema
	describe('articleSchema', () => {
		const article = {
			type_article: 'Produit',
			marque: 1,
			reference: 'REF001',
			designation: 'Produit Test',
			company: 1,
		};

		it.each([
			['1676,80', '1676,80', 'MAD', 'MAD', 'HT', 20, true],
			['1 676,80', '1 676,80', 'EUR', 'EUR', 'HT', 20, true],
			[0, 0, 'MAD', 'MAD', 'HT', 20, true],
			[1676.8, 1676.79, 'MAD', 'MAD', 'HT', 20, false],
			[1676.8, 2012.16, 'MAD', 'MAD', 'TTC', 20, true],
			[1676.8, 1676.8, 'MAD', 'MAD', 'TTC', 20, false],
			[16768, 1676.8, 'MAD', 'EUR', 'HT', 20, true],
		])(
			'compares %s purchase and %s sale at currency and tax precision',
			(purchase, sale, buyCurrency, sellCurrency, basis, vat, valid) => {
				const result = articleSchema.safeParse({
					...article,
					prix_achat: purchase,
					prix_vente: sale,
					devise_prix_achat: buyCurrency,
					devise_prix_vente: sellCurrency,
					prix_vente_base: basis,
					tva: vat,
				});
				expect(result.success).toBe(valid);
				if (!valid && !result.success)
					expect(result.error.issues).toEqual(
						expect.arrayContaining([
							expect.objectContaining({ path: ['prix_vente'], message: expect.stringContaining('supérieur ou égal') }),
						]),
					);
			},
		);

		it.each([
			[true, 'Produit', null, false],
			[true, 'Produit', 1, true],
			[true, 'Service', null, true],
			[false, 'Produit', null, true],
		])('requires a location only for stock-managed products (%s, %s, %s)', (enabled, type, location, valid) => {
			const result = getArticleSchema(enabled).safeParse({ ...article, type_article: type, emplacement: location });
			expect(result.success).toBe(valid);
			if (!result.success) expect(result.error.issues[0].path).toEqual(['emplacement']);
		});

		it.each(['prix_achat', 'prix_vente'])('accepts comma input and two decimal places for %s', (field) => {
			for (const price of ['833,', '833,33', '833.33', 833.33, 99_999_999.99]) {
				const result = articleSchema.safeParse({ ...article, [field]: price });
				expect(result.success).toBe(true);
				if (result.success)
					expect(result.data[field as 'prix_achat' | 'prix_vente']).toBe(Number(String(price).replace(',', '.')));
			}
		});

		it.each(['prix_achat', 'prix_vente'])('rejects more than two decimals for %s', (field) => {
			const result = articleSchema.safeParse({ ...article, [field]: '833,333' });
			expect(result.success).toBe(false);
			if (!result.success)
				expect(result.error.issues).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ path: [field], message: expect.stringContaining('2 chiffres') }),
					]),
				);
		});

		it('validates required fields', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF001',
					designation: 'Produit Test',
					company: 1,
				}),
			).not.toThrow();
		});
		it('fails with missing reference', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					designation: 'Produit Test',
					company: 1,
				}),
			).toThrow();
		});
	});

	// ✅ devisLineSchema
	describe('devisLineSchema', () => {
		it('validates a correct line', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 2,
					remise_type: 'Fixe',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('fails when prix_vente is less than prix_achat', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 200,
					prix_vente: 150,
					quantity: 1,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with negative quantity', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: -1,
					remise: 0,
				}),
			).toThrow();
		});

		it('requires remise when remise_type is provided', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Pourcentage',
				}),
			).toThrow();
		});

		it('fails when remise is non-integer or out of bounds for percentage', () => {
			// non-integer
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Fixe',
					remise: -1.5,
				}),
			).toThrow();

			// percentage out of bounds
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Pourcentage',
					remise: 150,
				}),
			).toThrow();
		});
	});

	// ✅ deviAddSchema
	describe('deviAddSchema', () => {
		it('validates required fields for adding a devis', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV100',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).not.toThrow();
		});

		it('accepts optional fields', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV101',
					year_part: '25',
					client: 2,
					date_devis: '2025-12-04',
					numero_demande_prix_client: 'REQ123',
					mode_paiement: null,
					remarque: 'note',
				}),
			).not.toThrow();
		});

		it('fails when required fields are missing', () => {
			expect(() =>
				deviAddSchema.parse({
					client: 1,
					date_devis: '2025-12-04',
				}),
			).toThrow();

			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV102',
					year_part: '25',
					date_devis: '2025-12-04',
				}),
			).toThrow();
		});
	});

	// ✅ deviSchema
	describe('deviSchema', () => {
		it('validates required fields (with explicit remise)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV001',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise: 0,
						},
					],
				}),
			).not.toThrow();
		});

		it('accepts when remise and remise_type are both omitted', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV010',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).not.toThrow();
		});

		it('validates when remise_type provided and remise present (top-level and line)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV012',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
					remise: 10,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise_type: 'Fixe',
							remise: 5,
						},
					],
				}),
			).not.toThrow();
		});

		it('fails when top-level remise_type is provided but remise is missing', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV011',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
				}),
			).toThrow();
		});

		it('fails when a line has remise_type but missing remise', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV013',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise_type: 'Pourcentage',
						},
					],
				}),
			).toThrow();
		});

		it('fails with missing client', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV002',
					year_part: '25',
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with missing numero_devis', () => {
			expect(() =>
				deviSchema.parse({
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with missing date_devis', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV003',
					year_part: '25',
					client: 1,
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('accepts missing mode_paiement (optional)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV004',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('fails with invalid line item (negative quantity)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV005',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: -1,
							remise: 0,
						},
					],
				}),
			).toThrow();
		});
	});

	// ✅ factureClientProformaSchema
	describe('factureClientProformaSchema', () => {
		it('validates required fields (with explicit remise)', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F001',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise: 0,
						},
					],
				}),
			).not.toThrow();
		});

		it('accepts when remise and remise_type are both omitted', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F010',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
				}),
			).not.toThrow();
		});

		it('validates when remise_type provided and remise present (top-level and line)', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F012',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
					remise: 10,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise_type: 'Fixe',
							remise: 5,
						},
					],
				}),
			).not.toThrow();
		});

		it('fails when top-level remise_type is provided but remise is missing', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F011',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
				}),
			).toThrow();
		});

		it('fails when a line has remise_type but missing remise', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F013',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise_type: 'Pourcentage',
						},
					],
				}),
			).toThrow();
		});

		it('fails with missing client', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F002',
					year_part: '25',
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with missing numero_facture', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with missing date_facture', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F003',
					year_part: '25',
					client: 1,
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('accepts missing mode_paiement (optional)', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F004',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('fails with invalid line item (negative quantity)', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F005',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: -1,
							remise: 0,
						},
					],
				}),
			).toThrow();
		});
	});

	// ✅ factureClientProformaAddSchema
	describe('factureClientProformaAddSchema', () => {
		it('validates required fields for adding a facture proforma', () => {
			expect(() =>
				factureClientProformaAddSchema.parse({
					numero_part: 'FA100',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
				}),
			).not.toThrow();
		});

		it('accepts optional fields', () => {
			expect(() =>
				factureClientProformaAddSchema.parse({
					numero_part: 'FA101',
					year_part: '25',
					client: 2,
					date_facture: '2025-12-04',
					numero_bon_commande_client: 'BC123',
					mode_paiement: null,
					remarque: 'note',
				}),
			).not.toThrow();
		});

		it('fails when required fields are missing', () => {
			expect(() =>
				factureClientProformaAddSchema.parse({
					client: 1,
					date_facture: '2025-12-04',
				}),
			).toThrow();

			expect(() =>
				factureClientProformaAddSchema.parse({
					numero_part: 'FA102',
					year_part: '25',
					date_facture: '2025-12-04',
				}),
			).toThrow();
		});
	});

	describe('internal supplier snapshot', () => {
		const baseValues = {
			numero_part: 'PF100',
			year_part: '26',
			client: 1,
			date_facture: '2026-08-17',
		};

		it('keeps the supplier optional while the document is a draft', () => {
			expect(() => factureProformaAddSchema.parse(baseValues)).not.toThrow();
			expect(() => factureProformaAddSchema.parse({ ...baseValues, fournisseur: 'Supplier One' })).not.toThrow();
		});

		it('normalizes a blank supplier on edit', () => {
			expect(() => factureProformaSchema.parse({ ...baseValues, fournisseur: '   ' })).not.toThrow();
			expect(() => factureProformaSchema.parse({ ...baseValues, fournisseur: 'Supplier One' })).not.toThrow();
		});

		it('accepts a blank supplier email and validates a provided address', () => {
			expect(() =>
				factureProformaSchema.parse({ ...baseValues, fournisseur: 'Supplier One', fournisseur_email: '' }),
			).not.toThrow();
			expect(() =>
				factureProformaSchema.parse({ ...baseValues, fournisseur: 'Supplier One', fournisseur_email: 'invalid' }),
			).toThrow();
			expect(() =>
				factureProformaSchema.parse({
					...baseValues,
					fournisseur: 'Supplier One',
					fournisseur_email: 'supplier@example.com',
				}),
			).not.toThrow();
		});
	});

	// ✅ bonDeLivraisonSchema
	describe('bonDeLivraisonSchema', () => {
		it('validates required fields (with explicit remise)', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL001',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					livre_par: 3,
					remise: 0,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise: 0,
						},
					],
				}),
			).not.toThrow();
		});

		it('accepts when remise and remise_type are both omitted', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL010',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
				}),
			).not.toThrow();
		});

		it('validates when remise_type provided and remise present (top-level and line)', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL012',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
					remise: 10,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise_type: 'Fixe',
							remise: 5,
						},
					],
				}),
			).not.toThrow();
		});

		it('fails when top-level remise_type is provided but remise is missing', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL011',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
				}),
			).toThrow();
		});

		it('fails when a line has remise_type but missing remise', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL013',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: 2,
							remise_type: 'Pourcentage',
						},
					],
				}),
			).toThrow();
		});

		it('fails with missing client', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL002',
					year_part: '25',
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with missing numero_bon_livraison', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('fails with missing date_bon_livraison', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL003',
					year_part: '25',
					client: 1,
					mode_paiement: 2,
					remise: 0,
				}),
			).toThrow();
		});

		it('accepts missing mode_paiement and livre_par (optional)', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL004',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('fails with invalid line item (negative quantity)', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL005',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise: 0,
					lignes: [
						{
							article: 1,
							prix_achat: 100,
							prix_vente: 150,
							quantity: -1,
							remise: 0,
						},
					],
				}),
			).toThrow();
		});
	});

	// ✅ bonDeLivraisonAddSchema
	describe('bonDeLivraisonAddSchema', () => {
		it('validates required fields for adding a bon de livraison', () => {
			expect(() =>
				bonDeLivraisonAddSchema.parse({
					numero_part: 'BLA100',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
				}),
			).not.toThrow();
		});

		it('accepts optional fields', () => {
			expect(() =>
				bonDeLivraisonAddSchema.parse({
					numero_part: 'BLA101',
					year_part: '25',
					client: 2,
					date_bon_livraison: '2025-12-04',
					numero_demande_prix_client: 'REQ123',
					mode_paiement: null,
					livre_par: null,
					remarque: 'note',
				}),
			).not.toThrow();
		});

		it('fails when required fields are missing', () => {
			expect(() =>
				bonDeLivraisonAddSchema.parse({
					client: 1,
					date_bon_livraison: '2025-12-04',
				}),
			).toThrow();

			expect(() =>
				bonDeLivraisonAddSchema.parse({
					numero_part: 'BLA102',
					year_part: '25',
					date_bon_livraison: '2025-12-04',
				}),
			).toThrow();
		});
	});

	// ✅ reglementSchema
	describe('reglementSchema', () => {
		it('validates correct input', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					mode_reglement: 2,
					libelle: 'Paiement',
					montant: 100.5,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).not.toThrow();
		});

		it('validates with minimal required fields', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: 0.01,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).not.toThrow();
		});

		it('accepts null for optional mode_reglement and libelle', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					mode_reglement: null,
					libelle: null,
					montant: 50,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).not.toThrow();
		});

		it('fails with missing facture_client', () => {
			expect(() =>
				reglementSchema.parse({
					montant: 100,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('fails with facture_client = 0 (requiredChoiceNumberField rejects 0)', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 0,
					montant: 100,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('fails with missing montant', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('fails with montant = 0 (below 0.01 minimum)', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: 0,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('fails with empty string montant (preprocessed to NaN)', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: '',
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('converts string montant with comma to number', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: '100,50',
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).not.toThrow();
		});

		it('converts regular string montant to number', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: '50.25',
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).not.toThrow();
		});

		it('fails with null montant (preprocessed to NaN)', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: null,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('fails with undefined montant (preprocessed to NaN)', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: undefined,
					date_reglement: '2025-01-01',
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('fails with missing date_reglement', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: 100,
					date_echeance: '2025-02-01',
				}),
			).toThrow();
		});

		it('passes without date_echeance', () => {
			expect(() =>
				reglementSchema.parse({
					facture_client: 1,
					montant: 100,
					date_reglement: '2025-01-01',
				}),
			).not.toThrow();
		});
	});

	// ✅ monthlyObjectivesSchema
	describe('monthlyObjectivesSchema', () => {
		it('validates correct input with all fields', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 10000,
					objectif_ca_eur: 5000,
					objectif_ca_usd: 6000,
					objectif_factures: 20,
					objectif_conversion: 75,
				}),
			).not.toThrow();
		});

		it('validates with minimal required fields', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('accepts null for optional currency fields', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_eur: null,
					objectif_ca_usd: null,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('accepts empty string for optional currency fields (preprocessed to null)', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_eur: '',
					objectif_ca_usd: '',
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('accepts undefined for optional currency fields', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_eur: undefined,
					objectif_ca_usd: undefined,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('converts string objectif_ca with comma to number', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: '1000,50',
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('converts string objectif_ca_eur with comma', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_eur: '500,25',
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('converts string objectif_ca_usd with comma', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_usd: '600,75',
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('converts numeric string objectif_factures', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: '10',
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('converts string objectif_conversion with comma', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: '75,5',
				}),
			).not.toThrow();
		});

		it('fails with missing objectif_ca', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with empty string objectif_ca (preprocessed to NaN)', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: '',
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with null objectif_ca (preprocessed to NaN)', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: null,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with negative objectif_ca', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: -100,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with negative objectif_ca_eur', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_eur: -100,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with negative objectif_ca_usd', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_usd: -100,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with missing objectif_factures', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with empty string objectif_factures (preprocessed to NaN)', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: '',
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with non-integer objectif_factures', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5.5,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with negative objectif_factures', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: -1,
					objectif_conversion: 50,
				}),
			).toThrow();
		});

		it('fails with missing objectif_conversion', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
				}),
			).toThrow();
		});

		it('fails with empty string objectif_conversion (preprocessed to NaN)', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: '',
				}),
			).toThrow();
		});

		it('fails with objectif_conversion > 100', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: 150,
				}),
			).toThrow();
		});

		it('fails with negative objectif_conversion', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: -10,
				}),
			).toThrow();
		});

		it('accepts objectif_conversion exactly 0', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 0,
					objectif_factures: 0,
					objectif_conversion: 0,
				}),
			).not.toThrow();
		});

		it('accepts objectif_conversion exactly 100', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: 100,
				}),
			).not.toThrow();
		});

		it('passes non-string number through preprocess for objectif_ca_eur', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_eur: 500,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('passes non-string number through preprocess for objectif_ca_usd', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_ca_usd: 600,
					objectif_factures: 5,
					objectif_conversion: 50,
				}),
			).not.toThrow();
		});

		it('passes non-string number through preprocess for objectif_conversion', () => {
			expect(() =>
				monthlyObjectivesSchema.parse({
					objectif_ca: 1000,
					objectif_factures: 5,
					objectif_conversion: 75,
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional clientSchema superRefine branch coverage
	describe('clientSchema superRefine branches', () => {
		it('PM: fails when raison_sociale is empty string (trimmed)', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL100',
					client_type: 'PM',
					company: 1,
					raison_sociale: '   ',
					email: 'pm@example.com',
					ville: 5,
					ICE: 'ICE123',
					registre_de_commerce: 'RC123',
					delai_de_paiement: 30,
				}),
			).toThrow();
		});

		it('PM: fails when ville is null', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL101',
					client_type: 'PM',
					company: 1,
					raison_sociale: 'Company',
					email: 'pm@example.com',
					ville: null,
					ICE: 'ICE123',
					registre_de_commerce: 'RC123',
					delai_de_paiement: 30,
				}),
			).toThrow();
		});

		it('PM: fails when ICE is undefined', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL102',
					client_type: 'PM',
					company: 1,
					raison_sociale: 'Company',
					email: 'pm@example.com',
					ville: 5,
					registre_de_commerce: 'RC123',
					delai_de_paiement: 30,
				}),
			).toThrow();
		});

		it('PM: passes when registre_de_commerce is empty string (now optional)', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL103',
					client_type: 'PM',
					company: 1,
					raison_sociale: 'Company',
					email: 'pm@example.com',
					ville: 5,
					ICE: 'ICE123',
					registre_de_commerce: '',
					delai_de_paiement: 30,
				}),
			).not.toThrow();
		});

		it('PM: fails when delai_de_paiement is null', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL104',
					client_type: 'PM',
					company: 1,
					raison_sociale: 'Company',
					email: 'pm@example.com',
					ville: 5,
					ICE: 'ICE123',
					registre_de_commerce: 'RC123',
					delai_de_paiement: null,
				}),
			).toThrow();
		});

		it('PP: fails when nom is empty string (trimmed)', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL200',
					client_type: 'PP',
					company: 2,
					email: 'pp@example.com',
					nom: '  ',
					prenom: 'Test',
					adresse: '123 Rue',
					tel: '0600000000',
					delai_de_paiement: 30,
					ville: 7,
				}),
			).toThrow();
		});

		it('PP: fails when prenom is null', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL201',
					client_type: 'PP',
					company: 2,
					email: 'pp@example.com',
					nom: 'Nom',
					prenom: null,
					adresse: '123 Rue',
					tel: '0600000000',
					delai_de_paiement: 30,
					ville: 7,
				}),
			).toThrow();
		});

		it('PP: fails when adresse is undefined', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL202',
					client_type: 'PP',
					company: 2,
					email: 'pp@example.com',
					nom: 'Nom',
					prenom: 'Prenom',
					tel: '0600000000',
					delai_de_paiement: 30,
					ville: 7,
				}),
			).toThrow();
		});

		it('PP: passes when tel is null', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL203',
					client_type: 'PP',
					company: 2,
					email: 'pp@example.com',
					nom: 'Nom',
					prenom: 'Prenom',
					adresse: '123 Rue',
					tel: null,
					delai_de_paiement: 30,
					ville: 7,
				}),
			).not.toThrow();
		});

		it('PP: fails when ville is null', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL204',
					client_type: 'PP',
					company: 2,
					email: 'pp@example.com',
					nom: 'Nom',
					prenom: 'Prenom',
					adresse: '123 Rue',
					tel: '0600000000',
					delai_de_paiement: 30,
					ville: null,
				}),
			).toThrow();
		});

		it('PP: fails when delai_de_paiement is undefined', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL205',
					client_type: 'PP',
					company: 2,
					email: 'pp@example.com',
					nom: 'Nom',
					prenom: 'Prenom',
					adresse: '123 Rue',
					tel: '0600000000',
					ville: 7,
				}),
			).toThrow();
		});

		it('CD: passes with PM-shaped fields empty', () => {
			expect(() =>
				clientSchema.parse({
					code_client: 'CL300',
					client_type: 'CD',
					company: 1,
					raison_sociale: '',
					ville: null,
					ICE: '',
					delai_de_paiement: null,
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional articleSchema refine branch coverage
	describe('articleSchema refine branches', () => {
		it('passes when both prix_achat and prix_vente are null', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF100',
					designation: 'Test Product',
					company: 1,
					prix_achat: null,
					prix_vente: null,
				}),
			).not.toThrow();
		});

		it('passes when prix_achat is null (one price missing)', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF101',
					designation: 'Test Product',
					company: 1,
					prix_achat: null,
					prix_vente: 150,
				}),
			).not.toThrow();
		});

		it('passes when prix_vente is undefined (one price missing)', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF102',
					designation: 'Test Product',
					company: 1,
					prix_achat: 100,
				}),
			).not.toThrow();
		});

		it('passes when prix_vente > prix_achat', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Service',
					marque: 1,
					reference: 'REF103',
					designation: 'Test Service',
					company: 1,
					prix_achat: 50,
					prix_vente: 100,
				}),
			).not.toThrow();
		});

		it('accepts equal purchase and sale prices', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF104',
					designation: 'Test Product',
					company: 1,
					prix_achat: 100,
					prix_vente: 100,
				}),
			).not.toThrow();
		});

		it('validates tva field as optional number', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF105',
					designation: 'Test Product',
					company: 1,
					tva: 20,
				}),
			).not.toThrow();
		});

		it('accepts tva as null', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF106',
					designation: 'Test Product',
					company: 1,
					tva: null,
				}),
			).not.toThrow();
		});

		it('accepts empty string tva (preprocessed to undefined)', () => {
			expect(() =>
				articleSchema.parse({
					type_article: 'Produit',
					marque: 1,
					reference: 'REF107',
					designation: 'Test Product',
					company: 1,
					tva: '',
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional devisLivraisonFactureLineSchema branch coverage
	describe('devisLivraisonFactureLineSchema superRefine branches', () => {
		it('converts string remise with comma to number', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 2,
					remise_type: 'Fixe',
					remise: '10,5',
				}),
			).not.toThrow();
		});

		it('passes with remise_type null (not treated as hasRemiseType)', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 2,
					remise_type: null,
					remise: 10,
				}),
			).not.toThrow();
		});

		it('passes when both prix_achat and prix_vente are null', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: null,
					prix_vente: null,
					quantity: 1,
					remise: 0,
				}),
			).not.toThrow();
		});

		it('passes when prix_achat is null (one price missing)', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: null,
					prix_vente: 150,
					quantity: 1,
					remise: 0,
				}),
			).not.toThrow();
		});

		it('fails with Fixe remise negative value', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Fixe',
					remise: -5,
				}),
			).toThrow();
		});

		it('passes with Pourcentage remise exactly 0', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Pourcentage',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('passes with Pourcentage remise exactly 100', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Pourcentage',
					remise: 100,
				}),
			).not.toThrow();
		});

		it('passes with Fixe remise exactly 0', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Fixe',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('fails with Pourcentage remise negative', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Pourcentage',
					remise: -10,
				}),
			).toThrow();
		});

		it('passes with remise provided but no remise_type (defaults to Pourcentage check)', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise: 50,
				}),
			).not.toThrow();
		});

		it('fails when remise_type provided and remise is NaN', () => {
			expect(() =>
				devisLivraisonFactureLineSchema.parse({
					article: 1,
					prix_achat: 100,
					prix_vente: 150,
					quantity: 1,
					remise_type: 'Fixe',
					remise: NaN,
				}),
			).toThrow();
		});
	});

	// ✅ Additional deviSchema superRefine branch coverage
	describe('deviSchema superRefine branches', () => {
		it('passes with remise but no remise_type (defaults check)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV020',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise: 10,
				}),
			).not.toThrow();
		});

		it('fails with Pourcentage remise > 100', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV021',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
					remise: 150,
				}),
			).toThrow();
		});

		it('fails with Fixe remise negative', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV022',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: -10,
				}),
			).toThrow();
		});

		it('passes with Fixe remise zero', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV023',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: 0,
				}),
			).not.toThrow();
		});

		it('converts string remise with comma', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV024',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: '10,5',
				}),
			).not.toThrow();
		});

		it('fails with remise_type and null remise', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV025',
					year_part: '25',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: null,
				}),
			).toThrow();
		});

		it('fails with invalid year_part (below 20)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV026',
					year_part: '10',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});

		it('fails with invalid year_part (above 99)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV027',
					year_part: '100',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});

		it('fails with empty year_part', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV028',
					year_part: '',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});

		it('fails with null year_part', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV029',
					year_part: null,
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});

		it('fails with non-integer year_part', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV030',
					year_part: '25.5',
					client: 1,
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});

		it('fails with client = empty string (requiredChoiceNumberField)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV031',
					year_part: '25',
					client: '',
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});

		it('fails with client = 0 (requiredChoiceNumberField)', () => {
			expect(() =>
				deviSchema.parse({
					numero_part: 'DV032',
					year_part: '25',
					client: '0',
					date_devis: '2025-12-04',
					mode_paiement: 2,
				}),
			).toThrow();
		});
	});

	// ✅ Additional factureClientProformaSchema superRefine branch coverage
	describe('factureClientProformaSchema superRefine branches', () => {
		it('passes with Fixe remise valid value', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F020',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: 50,
				}),
			).not.toThrow();
		});

		it('fails with Fixe remise negative', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F021',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: -5,
				}),
			).toThrow();
		});

		it('fails with Pourcentage remise > 100', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F022',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
					remise: 110,
				}),
			).toThrow();
		});

		it('passes with remise but no remise_type', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F023',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise: 10,
				}),
			).not.toThrow();
		});

		it('converts string remise with comma', () => {
			expect(() =>
				factureClientProformaSchema.parse({
					numero_part: 'F024',
					year_part: '25',
					client: 1,
					date_facture: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: '15,5',
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional bonDeLivraisonSchema superRefine branch coverage
	describe('bonDeLivraisonSchema superRefine branches', () => {
		it('passes with Fixe remise valid value', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL020',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: 50,
				}),
			).not.toThrow();
		});

		it('fails with Fixe remise negative', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL021',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: -5,
				}),
			).toThrow();
		});

		it('fails with Pourcentage remise > 100', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL022',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Pourcentage',
					remise: 110,
				}),
			).toThrow();
		});

		it('passes with remise but no remise_type', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL023',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise: 10,
				}),
			).not.toThrow();
		});

		it('converts string remise with comma', () => {
			expect(() =>
				bonDeLivraisonSchema.parse({
					numero_part: 'BL024',
					year_part: '25',
					client: 1,
					date_bon_livraison: '2025-12-04',
					mode_paiement: 2,
					remise_type: 'Fixe',
					remise: '15,5',
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional companySchema branch coverage
	describe('companySchema branches', () => {
		it('accepts optional email, phone, fax, site_web fields', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					email: 'company@example.com',
					telephone: '+212600000000',
					fax: '+212500000000',
					site_web: 'https://example.com',
				}),
			).not.toThrow();
		});

		it('accepts empty strings for optional fields (preprocessed to undefined)', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					email: '',
					telephone: '',
					fax: '',
					site_web: '',
				}),
			).not.toThrow();
		});

		it('accepts null for optional fields', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					email: null,
					telephone: null,
					fax: null,
					site_web: null,
				}),
			).not.toThrow();
		});

		it('fails with invalid email format', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					email: 'not-email',
				}),
			).toThrow();
		});

		it('fails with invalid phone format', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					telephone: 'abc',
				}),
			).toThrow();
		});

		it('fails with invalid URL format', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					site_web: 'not-a-url',
				}),
			).toThrow();
		});

		it('accepts managed_by array', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					managed_by: [{ pk: 1, role: 'Admin' }],
				}),
			).not.toThrow();
		});

		it('accepts uses_foreign_currency boolean', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					uses_foreign_currency: true,
				}),
			).not.toThrow();
		});

		it('accepts logo and cachet base64 image fields', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					logo: 'data:image/png;base64,abc123',
					cachet: 'data:image/png;base64,xyz789',
				}),
			).not.toThrow();
		});

		it('accepts logo and cachet URL fields', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					logo: 'https://example.com/logo.png',
					cachet: 'https://example.com/cachet.png',
				}),
			).not.toThrow();
		});

		it('accepts logo as null', () => {
			expect(() =>
				companySchema.parse({
					raison_sociale: 'My Company',
					ICE: '123456',
					nbr_employe: '10',
					logo: null,
					logo_cropped: null,
					cachet: null,
					cachet_cropped: null,
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional userSchema branch coverage
	describe('userSchema branches', () => {
		it('accepts optional companies array', () => {
			expect(() =>
				userSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					email: 'al@example.com',
					gender: 'M',
					is_active: true,
					is_staff: false,
					companies: [{ membership_id: 1, company_id: 1, raison_sociale: 'Co', role: 'Admin' }],
				}),
			).not.toThrow();
		});

		it('accepts avatar fields', () => {
			expect(() =>
				userSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					email: 'al@example.com',
					gender: 'M',
					is_active: true,
					is_staff: false,
					avatar: 'data:image/png;base64,abc',
					avatar_cropped: 'https://example.com/avatar.png',
				}),
			).not.toThrow();
		});

		it('accepts null avatar fields', () => {
			expect(() =>
				userSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					email: 'al@example.com',
					gender: 'M',
					is_active: true,
					is_staff: false,
					avatar: null,
					avatar_cropped: null,
				}),
			).not.toThrow();
		});

		it('fails with short first_name', () => {
			expect(() =>
				userSchema.parse({
					first_name: 'A',
					last_name: 'User',
					email: 'al@example.com',
					gender: 'M',
					is_active: true,
					is_staff: false,
				}),
			).toThrow();
		});
	});

	// ✅ Additional profilSchema branch coverage
	describe('profilSchema branches', () => {
		it('accepts gender and avatar fields', () => {
			expect(() =>
				profilSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					gender: 'M',
					avatar: 'data:image/png;base64,abc',
					avatar_cropped: 'https://example.com/avatar.png',
				}),
			).not.toThrow();
		});

		it('accepts null avatar fields', () => {
			expect(() =>
				profilSchema.parse({
					first_name: 'Al',
					last_name: 'User',
					avatar: null,
					avatar_cropped: null,
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional deviAddSchema and year_part branch coverage
	describe('deviAddSchema year_part branches', () => {
		it('fails with year_part below 20', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV200',
					year_part: '10',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with year_part above 99', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV201',
					year_part: '100',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with empty year_part (preprocessed to undefined)', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV202',
					year_part: '',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with null year_part (preprocessed to undefined)', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV203',
					year_part: null,
					client: 1,
					date_devis: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with non-integer year_part', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV204',
					year_part: '25.5',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).toThrow();
		});

		it('accepts valid year_part at boundary 20', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV205',
					year_part: '20',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).not.toThrow();
		});

		it('accepts valid year_part at boundary 99', () => {
			expect(() =>
				deviAddSchema.parse({
					numero_part: 'DV206',
					year_part: '99',
					client: 1,
					date_devis: '2025-12-04',
				}),
			).not.toThrow();
		});
	});

	// ✅ Additional factureClientProformaAddSchema year_part branches
	describe('factureClientProformaAddSchema year_part branches', () => {
		it('fails with invalid year_part', () => {
			expect(() =>
				factureClientProformaAddSchema.parse({
					numero_part: 'FA200',
					year_part: '10',
					client: 1,
					date_facture: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with empty year_part', () => {
			expect(() =>
				factureClientProformaAddSchema.parse({
					numero_part: 'FA201',
					year_part: '',
					client: 1,
					date_facture: '2025-12-04',
				}),
			).toThrow();
		});
	});

	// ✅ Additional bonDeLivraisonAddSchema year_part branches
	describe('bonDeLivraisonAddSchema year_part branches', () => {
		it('fails with invalid year_part', () => {
			expect(() =>
				bonDeLivraisonAddSchema.parse({
					numero_part: 'BLA200',
					year_part: '10',
					client: 1,
					date_bon_livraison: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with empty year_part', () => {
			expect(() =>
				bonDeLivraisonAddSchema.parse({
					numero_part: 'BLA201',
					year_part: '',
					client: 1,
					date_bon_livraison: '2025-12-04',
				}),
			).toThrow();
		});

		it('fails with non-integer year_part', () => {
			expect(() =>
				bonDeLivraisonAddSchema.parse({
					numero_part: 'BLA202',
					year_part: '25.5',
					client: 1,
					date_bon_livraison: '2025-12-04',
				}),
			).toThrow();
		});
	});

	// ✅ passwordResetCodeSchema additional branches
	describe('passwordResetCodeSchema additional branches', () => {
		it('fails with multi-digit input', () => {
			expect(() =>
				passwordResetCodeSchema.parse({ one: '12', two: '2', three: '3', four: '4', five: '5', six: '6' }),
			).toThrow();
		});

		it('fails with empty string', () => {
			expect(() =>
				passwordResetCodeSchema.parse({ one: '', two: '2', three: '3', four: '4', five: '5', six: '6' }),
			).toThrow();
		});
	});

	// ✅ loginSchema additional branches
	describe('loginSchema additional branches', () => {
		it('fails with short password', () => {
			expect(() => loginSchema.parse({ email: 'test@example.com', password: 'short' })).toThrow();
		});

		it('fails with empty email', () => {
			expect(() => loginSchema.parse({ email: '', password: 'password123' })).toThrow();
		});
	});

	// ✅ changePasswordSchema additional branches
	describe('changePasswordSchema additional branches', () => {
		it('fails with short old_password', () => {
			expect(() =>
				changePasswordSchema.parse({
					old_password: 'short',
					new_password: 'newPass123',
					new_password2: 'newPass123',
				}),
			).toThrow();
		});

		it('fails with undefined old_password (preprocessed to empty)', () => {
			expect(() =>
				changePasswordSchema.parse({
					new_password: 'newPass123',
					new_password2: 'newPass123',
				}),
			).toThrow();
		});
	});
});

describe('logistiqueSupplierSchema', () => {
	const schema = logistiqueSupplierSchema(fr.logistique);
	const formikSchema = toFormikValidationSchema(schema);

	test('optional email stays optional after Formik prepares empty values', async () => {
		await expect(
			formikSchema.validate(prepareDataForValidation({ nom: 'Fournisseur', email: '' })),
		).resolves.toBeUndefined();
	});

	test('empty name and malformed email have clear validation messages', async () => {
		await expect(formikSchema.validate(prepareDataForValidation({ nom: '', email: '' }))).rejects.toMatchObject({
			inner: expect.arrayContaining([
				expect.objectContaining({ path: 'nom', message: fr.logistique.supplierRequired }),
			]),
		});
		expect(schema.safeParse({ nom: '  ', email: '' }).success).toBe(false);
		expect(schema.safeParse({ nom: 'Test', email: 'wrong' }).success).toBe(false);
		expect(schema.safeParse({ nom: 'x'.repeat(256), email: '' }).success).toBe(false);
	});

	test('values trim surrounding spaces and accept a valid email', () => {
		expect(schema.parse({ nom: '  Fournisseur  ', email: '  contact@example.com  ' })).toEqual({
			nom: 'Fournisseur',
			email: 'contact@example.com',
		});
	});
});

describe('supplierPurchaseSchemas', () => {
	const emptyValues = (): PurchaseFormValues => ({
		fournisseur_record: '',
		fournisseur: '',
		fournisseur_email: '',
		marque: '',
		responsable: '',
		date_prevue: '',
		date_commande_client: '',
		numero_proforma_fournisseur: '',
		date_proforma_fournisseur: '',
		montant_proforma_fournisseur: '',
		devise_proforma_fournisseur: '',
		condition_achat: '',
		incoterm: '',
		delai_proforma_jours: '',
		origine_marchandise: '',
		nature_marchandise: '',
		poids_net: '',
		poids_brut: '',
		volume: '',
		notes_ecarts_proforma: '',
		numero_domiciliation: '',
		banque: '',
		montant_titre_importation: '',
		devise_titre_importation: '',
		date_titre_importation: '',
		date_debut_production: '',
		date_expedition_prevue: '',
		date_expedition_reelle: '',
		date_arrivee_maroc: '',
		documents_remis_banque_le: '',
		date_reelle: '',
		transport: '',
		statut_documents_originaux: '',
		cout_transport: '',
		frais_transit: '',
		frais_douane: '',
		tva: '',
		livraison_locale: '',
		autres_frais: '',
		remarque: '',
		note: '',
		reference_reception: '',
		echeance_id: '',
		date_echeance: '',
		date_paiement: '',
		methode_paiement: '',
		montant_paye: '',
		reference_paiement: '',
		commentaire_paiement: '',
		statut: '',
		ecart_prix_proforma: false,
		ecart_quantite_proforma: false,
		ecart_autre_proforma: false,
		documents_originaux_requis: false,
		confirmer_production: false,
		decision: 'control',
		lignes: [],
		reception_lignes: [],
		proforma_fournisseur_file: null,
		titre_importation_file: null,
		documents_originaux_file: null,
		justificatifs_file: null,
		swift_file: null,
		fichier: null,
	});

	// Formik converts empty strings to undefined before calling validationSchema.
	const validate = (mode: PurchaseFormMode, values: PurchaseFormValues, context: SupplierPurchaseSchemaContext = {}) =>
		toFormikValidationSchema(getSupplierPurchaseSchema(mode, context)).validate(prepareDataForValidation(values));

	const past = '2020-01-15';
	const validCases: Array<[PurchaseFormMode, Partial<PurchaseFormValues>, SupplierPurchaseSchemaContext?]> = [
		['dossier', { fournisseur: 'Fournisseur test', responsable: '1' }],
		[
			'proforma',
			{
				numero_proforma_fournisseur: 'PF-001',
				date_proforma_fournisseur: past,
				montant_proforma_fournisseur: '10',
				devise_proforma_fournisseur: 'USD',
				condition_achat: 'receipt100',
				incoterm: 'FOB',
				delai_proforma_jours: '3',
				lignes: [
					{
						article: 1,
						article_reference: '',
						designation: '',
						quantity: '1',
						prix_achat: '10',
						expected_emplacement: null,
					},
				],
			},
			{ existingProformaFile: true },
		],
		[
			'titre',
			{
				numero_domiciliation: 'TI-001',
				banque: 'Banque test',
				montant_titre_importation: '10',
				devise_titre_importation: 'USD',
				date_titre_importation: past,
			},
			{ existingTitleFile: true },
		],
		['production', { date_expedition_prevue: past }],
		['expedition', { date_expedition_reelle: past }],
		['transit', {}],
		['reception', { date_reelle: past }, { managedReceipt: false }],
		[
			'reception',
			{
				reception_lignes: [
					{
						logistics_line: 1,
						article: 1,
						article_reference: '',
						designation: '',
						remaining_quantity: '2',
						quantity: '1',
						emplacement: '1',
					},
				],
			},
			{ managedReceipt: true },
		],
		['couts', {}],
		['demande_paiement', { echeance_id: '1', date_echeance: past }],
		[
			'paiement',
			{ echeance_id: '1', date_paiement: past, methode_paiement: 'Virement', montant_paye: '10' },
			{ maxPayment: 10 },
		],
		['justificatif', { echeance_id: '1', swift_file: new File(['proof'], 'preuve.pdf', { type: 'application/pdf' }) }],
		['remarque', { remarque: 'Réception confirmée.' }],
	];

	it.each(validCases.map(([mode, changes, context = {}]) => [mode, changes, context] as const))(
		'%s accepts its required fields while other steps remain empty',
		async (mode, changes, context) => {
			await expect(validate(mode, { ...emptyValues(), ...changes }, context)).resolves.toBeUndefined();
		},
	);

	it('requires a real production date on confirmation and correction, and allows same-day shipping', async () => {
		const plan = { ...emptyValues(), date_expedition_prevue: past };
		await expect(validate('production', { ...plan, confirmer_production: true })).rejects.toMatchObject({
			inner: [expect.objectContaining({ path: 'date_debut_production' })],
		});
		await expect(validate('production', plan, { productionConfirmed: true })).rejects.toMatchObject({
			inner: [expect.objectContaining({ path: 'date_debut_production' })],
		});
		await expect(
			validate('production', { ...plan, confirmer_production: true, date_debut_production: past }),
		).resolves.toBeUndefined();
	});
	it.each([
		['production', '2020-01-16', past, '', 'date_expedition_prevue'],
		['production', '2999-01-01', '2999-01-02', '', 'date_debut_production'],
		['production', past, past, '2020-01-14', 'date_debut_production'],
		['expedition', past, past, '2020-01-14', 'date_expedition_reelle'],
	] as const)('rejects incorrect chronology on %s for %s, %s and %s', async (mode, start, plan, actual, path) => {
		await expect(
			validate(mode, {
				...emptyValues(),
				date_debut_production: start,
				date_expedition_prevue: plan,
				date_expedition_reelle: actual,
			}),
		).rejects.toMatchObject({
			inner: [expect.objectContaining({ path })],
		});
	});

	it('only reports the missing dossier fields in French after Formik normalization', async () => {
		await expect(validate('dossier', emptyValues())).rejects.toMatchObject({
			inner: [
				{ path: 'fournisseur', message: 'Ce champ est obligatoire.' },
				{ path: 'responsable', message: 'Ce champ est obligatoire.' },
			],
		});
	});

	it('keeps an invalid optional email visible instead of treating it as empty', async () => {
		await expect(
			validate('dossier', { ...emptyValues(), fournisseur: 'Test', responsable: '1', fournisseur_email: 'invalid' }),
		).rejects.toMatchObject({
			inner: [{ path: 'fournisseur_email', message: 'Saisissez une adresse e-mail valide.' }],
		});
	});

	it('allows at most four decimals on supplier unit prices', async () => {
		const [, changes, context] = validCases[1];
		const check = (prix_achat: string) =>
			validate('proforma', { ...emptyValues(), ...changes, lignes: [{ ...changes.lignes![0], prix_achat }] }, context);
		await check('14.2760');
		await expect(check('14.27601')).rejects.toMatchObject({
			inner: [expect.objectContaining({ path: 'lignes.0.prix_achat' })],
		});
	});

	it('still requires a selected article quantity when its empty value becomes undefined', async () => {
		const [, changes, context] = validCases[1];
		await expect(
			validate(
				'proforma',
				{ ...emptyValues(), ...changes, lignes: [{ ...changes.lignes![0], quantity: '' }] },
				context,
			),
		).rejects.toMatchObject({
			inner: [{ path: 'lignes.0.quantity', message: 'Ce champ est obligatoire.' }],
		});
	});

	it.each(['LC', 'Virement', 'Remise documentaire'])('accepts the actual payment method %s', async (method) => {
		await expect(
			validate('paiement', {
				...emptyValues(),
				echeance_id: '1',
				date_paiement: past,
				montant_paye: '10',
				methode_paiement: method,
			}),
		).resolves.toBeUndefined();
	});

	it.each(['', 'Carte bancaire'])('rejects an unavailable actual payment method %s', async (method) => {
		await expect(
			validate('paiement', {
				...emptyValues(),
				echeance_id: '1',
				date_paiement: past,
				montant_paye: '10',
				methode_paiement: method,
			}),
		).rejects.toMatchObject({
			inner: [{ path: 'methode_paiement', message: 'Choisissez une méthode de paiement.' }],
		});
	});
});

it.each([undefined, null, ''])('requires an article brand (%s)', (marque) => {
	const result = articleSchema.safeParse({
		reference: 'ART1',
		designation: 'Produit',
		company: 1,
		type_article: 'Produit',
		marque,
	});
	expect(result.success).toBe(false);
	if (!result.success) expect(result.error.issues.map((entry) => entry.path)).toContainEqual(['marque']);
});

it('accepts a 20 MB logistics attachment and rejects an extra byte', () => {
	const file = new File(['%PDF-1.4'], 'receipt.pdf', { type: 'application/pdf' });
	Object.defineProperty(file, 'size', { value: 20 * 1024 * 1024, configurable: true });
	expect(creditOpeningSchema.safeParse({ accuse_ouverture_file: file }).success).toBe(true);
	Object.defineProperty(file, 'size', { value: file.size + 1 });
	const result = creditOpeningSchema.safeParse({ accuse_ouverture_file: file });
	expect(result.error?.issues[0]?.message).toBe('Le fichier ne doit pas dépasser 20 Mo.');
});
