import { PdfPreviewProvider } from '@/providers/pdfPreviewProvider';
import { type ReactNode, Suspense } from 'react';
import AppUpdate from '@/components/shared/appUpdate/appUpdate';
import { ChatAIAssistant } from '@/components/pages/dashboard/chat-ui/chat-ai-assistant';

const DashboardLayout = ({ children }: { children: ReactNode }) => {
	return (
		<section>
			<AppUpdate />
			<PdfPreviewProvider>{children}</PdfPreviewProvider>
			{process.env.NEXT_PUBLIC_CHAT_AI_ASSISTANT_ENABLED === 'true' && (
				<Suspense fallback={null}>
					<ChatAIAssistant />
				</Suspense>
			)}
		</section>
	);
};

export default DashboardLayout;
