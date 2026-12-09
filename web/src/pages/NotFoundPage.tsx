import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div>
      <h1 className="text-xl font-semibold">页面不存在</h1>
      <Link to="/" className="mt-2 inline-block text-sm text-slate-500 hover:text-slate-900">
        回到首页
      </Link>
    </div>
  );
}
