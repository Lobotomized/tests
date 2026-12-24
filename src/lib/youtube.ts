export function toYouTubeEmbed(url: string) {
	try {
		const u = new URL(url);
		if (u.hostname.includes('youtube.com')) {
			const id = u.searchParams.get('v') || '';
			return id ? `https://www.youtube.com/embed/${id}` : url;
		}
		if (u.hostname.includes('youtu.be')) {
			const id = u.pathname.replace('/', '');
			return id ? `https://www.youtube.com/embed/${id}` : url;
		}
		return url;
	} catch {
		return url;
	}
}
