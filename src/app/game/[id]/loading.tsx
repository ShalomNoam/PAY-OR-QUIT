export default function Loading() {
  return <div className="wrap space-y-5 pt-16" aria-busy="true"><div className="flex items-center gap-5"><div className="skeleton size-24" /><div className="skeleton h-12 flex-1" /></div><div className="skeleton h-16" /><div className="skeleton h-96" /><div className="skeleton h-72" /></div>;
}
