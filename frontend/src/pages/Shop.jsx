import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMedicines } from '../services/medicine.api.js';
import { fetchCategories } from '../services/category.api.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Select } from '../components/ui/Input.jsx';
import { SearchBar } from '../components/ui/SearchBar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { useCart } from '../hooks/useCart.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../hooks/useToast.js';
import { formatCurrency, formatDate, errorMessage } from '../utils/format.js';

export default function Shop() {
  const { addItem, itemCount } = useCart();
  const toast = useToast();

  const [query, setQuery] = useState({
    page: 1,
    limit: 12,
    search: '',
    categoryId: '',
    status: 'in_stock', // customers never see expired or sold-out stock
    sortBy: 'name',
    sortOrder: 'asc',
  });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [isLoading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(query.search);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    fetchMedicines({ ...query, search: debouncedSearch })
      .then((response) => {
        setRows(response.data);
        setMeta(response.meta);
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [query, debouncedSearch, toast]);

  useEffect(load, [load]);

  const handleAdd = (medicine) => {
    addItem(medicine, 1);
    toast.success(`${medicine.name} added to cart`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={query.search}
          onChange={(search) => setQuery((c) => ({ ...c, page: 1, search }))}
          placeholder="Search medicines…"
          className="sm:max-w-xs"
        />

        <Select
          value={query.categoryId}
          onChange={(event) => setQuery((c) => ({ ...c, page: 1, categoryId: event.target.value }))}
          className="sm:w-44"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>

        <Select
          value={`${query.sortBy}:${query.sortOrder}`}
          onChange={(event) => {
            const [sortBy, sortOrder] = event.target.value.split(':');
            setQuery((c) => ({ ...c, page: 1, sortBy, sortOrder }));
          }}
          className="sm:w-44"
        >
          <option value="name:asc">Name A–Z</option>
          <option value="price:asc">Price, low to high</option>
          <option value="price:desc">Price, high to low</option>
          <option value="expiry_date:desc">Freshest first</option>
        </Select>

        {itemCount > 0 && (
          <Link to="/cart" className="sm:ml-auto">
            <Button>View cart ({itemCount})</Button>
          </Link>
        )}
      </div>

      {isLoading ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState title="Nothing matches that" message="Try a different search or category." />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((medicine) => (
              <Card
                key={medicine.id}
                className="animate-fade-up flex flex-col overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="grid h-32 place-items-center border-b border-slate-100 bg-slate-50">
                  {medicine.image_url ? (
                    <img src={medicine.image_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl text-slate-200">℞</span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold leading-snug text-slate-900">{medicine.name}</h3>
                    {medicine.is_low_stock && <Badge tone="amber">Few left</Badge>}
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {medicine.manufacturer || 'Generic'} · {medicine.category_name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Expires {formatDate(medicine.expiry_date)}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                    <div>
                      <p className="text-base font-semibold tabular-nums text-slate-900">
                        {formatCurrency(medicine.price)}
                      </p>
                      <p className="text-xs text-slate-400">{medicine.stock} in stock</p>
                    </div>
                    <Button size="sm" onClick={() => handleAdd(medicine)}>
                      Add
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <Pagination meta={meta} onPageChange={(page) => setQuery((c) => ({ ...c, page }))} />
          </Card>
        </>
      )}
    </div>
  );
}
