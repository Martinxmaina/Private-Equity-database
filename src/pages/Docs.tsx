import { useParams, Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import clsx from 'clsx'
import { docSections, docContent } from '../docs/content'

export default function Docs({ inline }: { inline?: boolean }) {
	const { slug } = useParams<{ slug?: string }>()
	const currentSlug = slug ?? 'intro'
	const content = docContent[currentSlug] ?? docContent.intro

	return (
		<div className={clsx("flex flex-col gap-8 fade-up", !inline && "pb-16 max-w-5xl mx-auto w-full")}>
			{!inline && (
				<div>
					<p className="text-xs font-semibold text-[#474747] uppercase tracking-widest mb-2">Developer</p>
					<h2 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }} className="text-4xl font-bold text-[#131b2e]">API Documentation</h2>
					<p className="text-[#474747] mt-2 text-sm">PE Firms API reference and guides.</p>
				</div>
			)}

			<div className="flex flex-col md:flex-row gap-8 items-start">
				{/* Sidebar */}
				<aside className="w-full md:w-56 shrink-0 flex flex-col gap-1.5 surface-lowest rounded-3xl p-5" style={{ backgroundColor: '#ffffff' }}>
					<p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest mb-2 pl-2">Contents</p>
					{docSections.map((s) => (
						<Link
							key={s.slug}
							to={s.slug === 'intro' ? (inline ? '/account' : '/docs') : (inline ? `/account?doc=${s.slug}` : `/docs/${s.slug}`)}
							className={clsx(
								"block px-4 py-2 rounded-2xl text-sm font-medium spring-transition",
								(s.slug === 'intro' && !slug) || s.slug === currentSlug
									? "surface-low text-[#131b2e] shadow-sm font-bold"
									: "text-[#474747] hover:surface-low hover:text-[#131b2e]"
							)}
						>
							{s.title}
						</Link>
					))}
				</aside>

				{/* Main content */}
				<div className="flex-1 w-full min-w-0 surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
					<article className="prose prose-sm max-w-none prose-headings:font-bold prose-headings:text-[#131b2e] prose-p:text-[#474747] prose-a:text-[#131b2e] prose-strong:text-[#131b2e] prose-code:bg-[#f2f3ff] prose-code:text-[#131b2e] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-lg prose-code:-tracking-[0.01em] prose-pre:bg-[#131b2e] prose-pre:text-[#e2e2e2] prose-pre:rounded-2xl">
						<ReactMarkdown>{content}</ReactMarkdown>
					</article>
				</div>
			</div>
		</div>
	)
}
