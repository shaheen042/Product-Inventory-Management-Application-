import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Search,
  Store,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  createVendor,
  deleteVendor,
  fetchVendors,
  updateVendor,
} from '../services/vendorService';
import { getErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import FormField from '../components/FormField';
import { FALLBACK_IMAGE } from '../utils/formatters';

const DEFAULT_ORIGIN = { lat: 19.0176, lng: 72.8562, label: 'Warehouse (Mumbai)' };

const EMPTY_FORM = {
  shopName: '',
  name: '',
  contactNo: '',
  address: '',
  category: '',
  image: '',
  latitude: '',
  longitude: '',
  status: 'ACTIVE',
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function VendorsPage() {
  const { showToast } = useToast();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);

  const [origin, setOrigin] = useState(DEFAULT_ORIGIN);
  const [locating, setLocating] = useState(false);
  const [liveTracking, setLiveTracking] = useState(false);
  const [radiusKm, setRadiusKm] = useState('all');
  const [selectedId, setSelectedId] = useState('');
  const watchIdRef = useRef(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [targetDelete, setTargetDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchVendors();
      setVendors(data);
      if (data.length > 0) {
        setSelectedId((prev) => prev || data[0].id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load vendors.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const enrichedVendors = useMemo(() => {
    const withDist = vendors.map((v) => {
      const hasCoords =
        v.latitude !== null &&
        v.longitude !== null &&
        !Number.isNaN(Number(v.latitude)) &&
        !Number.isNaN(Number(v.longitude));

      const distanceKm = hasCoords
        ? haversineKm(
            origin.lat,
            origin.lng,
            Number(v.latitude),
            Number(v.longitude)
          )
        : null;

      return { ...v, distanceKm };
    });

    const sortedByDist = [...withDist]
      .filter((v) => v.distanceKm !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const nearestIds = new Set(sortedByDist.slice(0, 2).map((v) => v.id));

    return withDist.map((v) => ({
      ...v,
      isNearest: nearestIds.has(v.id),
      isNearby: v.distanceKm !== null && v.distanceKm <= 2,
    }));
  }, [vendors, origin]);

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    const maxRadius = radiusKm === 'all' ? null : Number(radiusKm);

    const list = enrichedVendors.filter((v) => {
      const matchesSearch =
        !term ||
        (v.shopName || '').toLowerCase().includes(term) ||
        v.name.toLowerCase().includes(term) ||
        v.contactNo.toLowerCase().includes(term) ||
        (v.address || '').toLowerCase().includes(term) ||
        (v.category || '').toLowerCase().includes(term);

      const matchesRadius =
        maxRadius === null ||
        (v.distanceKm !== null && v.distanceKm <= maxRadius);

      return matchesSearch && matchesRadius;
    });

    return [...list].sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.distanceKm !== null) return -1;
      if (b.distanceKm !== null) return 1;
      return 0;
    });
  }, [enrichedVendors, debouncedSearch, radiusKm]);

  const nearestSpots = useMemo(
    () =>
      enrichedVendors
        .filter((v) => v.distanceKm !== null)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 3),
    [enrichedVendors]
  );

  const selectedVendor = useMemo(
    () =>
      enrichedVendors.find((v) => v.id === selectedId) ||
      filtered[0] ||
      null,
    [enrichedVendors, selectedId, filtered]
  );

  function toggleLiveGps() {
    if (!navigator.geolocation) {
      showToast('GPS is not supported by your browser.', 'error');
      return;
    }

    if (liveTracking) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setLiveTracking(false);
      setLocating(false);
      showToast('Live GPS tracking stopped.');
      return;
    }

    setLocating(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `Live GPS (±${Math.round(pos.coords.accuracy)}m)`,
        });
        setLocating(false);
        setLiveTracking(true);
      },
      () => {
        setLocating(false);
        setLiveTracking(false);
        showToast(
          'GPS permission denied. Using default warehouse coordinates.',
          'error'
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(vendor) {
    setEditing(vendor);
    setForm({
      shopName: vendor.shopName || '',
      name: vendor.name || '',
      contactNo: vendor.contactNo || '',
      address: vendor.address || '',
      category: vendor.category || '',
      image: vendor.image || '',
      latitude: vendor.latitude ?? '',
      longitude: vendor.longitude ?? '',
      status: vendor.status || 'ACTIVE',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        setForm((p) => ({ ...p, image: canvas.toDataURL('image/jpeg', 0.82) }));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = {};
    if (!form.shopName.trim()) errs.shopName = 'Shop name is required.';
    if (!form.name.trim()) errs.name = 'Vendor name is required.';
    if (!form.contactNo.trim()) errs.contactNo = 'Phone number is required.';
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const updated = await updateVendor(editing.id, form);
        setVendors((prev) =>
          prev.map((v) => (v.id === updated.id ? updated : v))
        );
        showToast('Vendor updated.');
      } else {
        const created = await createVendor(form);
        setVendors((prev) => [...prev, created]);
        setSelectedId(created.id);
        showToast('Vendor added.');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to save vendor.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!targetDelete) return;
    setDeleting(true);
    try {
      await deleteVendor(targetDelete.id);
      setVendors((prev) => prev.filter((v) => v.id !== targetDelete.id));
      showToast(`Deleted "${targetDelete.shopName || targetDelete.name}".`);
      setTargetDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete vendor.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const mapQuery = selectedVendor
    ? selectedVendor.latitude !== null && selectedVendor.longitude !== null
      ? `${selectedVendor.latitude},${selectedVendor.longitude}`
      : selectedVendor.address || selectedVendor.shopName
    : `${origin.lat},${origin.lng}`;

  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=14&output=embed`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Vendors</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Suppliers, shop details, and nearest vendor navigation.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleLiveGps}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border shadow-sm transition-colors ${
              liveTracking
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                liveTracking ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
              }`}
            />
            <LocateFixed className="w-4 h-4 text-blue-600" />
            {locating
              ? 'Starting GPS...'
              : liveTracking
                ? 'Live GPS: ON'
                : 'Live GPS'}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add vendor
          </button>
        </div>
      </div>

      {/* Search & Nearby Radius Filter */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by shop name, vendor, phone, or address..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>
          <select
            value={radiusKm}
            onChange={(e) => setRadiusKm(e.target.value)}
            className="sm:w-44 px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          >
            <option value="all">All distances</option>
            <option value="1">Within 1 km</option>
            <option value="2">Within 2 km</option>
            <option value="5">Within 5 km</option>
          </select>
        </div>
        <p className="text-xs text-slate-500">
          Origin: <span className="font-medium text-slate-700">{origin.label}</span>
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading vendors..." />
      ) : error ? (
        <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No vendors found"
          description={
            search
              ? 'No vendor matched your search.'
              : 'Add your suppliers and distributors to keep contacts handy.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Vendor Cards List */}
          <div className="lg:col-span-7 space-y-3">
            {filtered.map((vendor) => {
              const isSelected = selectedVendor?.id === vendor.id;
              return (
                <div
                  key={vendor.id}
                  onClick={() => setSelectedId(vendor.id)}
                  className={`cursor-pointer bg-white rounded-xl p-4 border transition-all ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-500/15 shadow-sm'
                      : vendor.isNearest
                        ? 'border-emerald-300 bg-emerald-50/20 hover:border-emerald-400'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={vendor.image || FALLBACK_IMAGE}
                        alt={vendor.shopName}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }}
                        className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-slate-50 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">{vendor.shopName}</span>
                          </h3>
                          {vendor.isNearest && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Nearest Spot
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-slate-700 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Vendor: <strong>{vendor.name}</strong></span>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono text-slate-400">{vendor.id}</span>
                        </p>

                        <div className="mt-1.5 flex items-center flex-wrap gap-2">
                          {vendor.category && (
                            <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-blue-50 text-blue-700 border border-blue-200">
                              {vendor.category}
                            </span>
                          )}
                          {vendor.distanceKm !== null && (
                            <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-slate-100 text-slate-700 tabular-nums">
                              {vendor.distanceKm.toFixed(1)} km away
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={vendor.status} />
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="space-y-1">
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-semibold text-slate-800">{vendor.contactNo}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{vendor.address || 'No address provided'}</span>
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1 self-end sm:self-center shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEdit(vendor)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetDelete(vendor)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 rounded hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Sticky Google Map & Nearest Spots */}
          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Google Map Navigation
                  </p>
                  <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                    {selectedVendor?.shopName || 'Vendor Map'}
                  </p>
                </div>
                {selectedVendor && (
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shrink-0"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Directions
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="h-80 bg-slate-100">
                <iframe
                  title="Vendor Location Map"
                  src={mapEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              {selectedVendor && (
                <div className="p-4 bg-slate-50/70 border-t border-slate-200 text-xs space-y-1">
                  <p className="font-semibold text-slate-900">
                    {selectedVendor.shopName} — {selectedVendor.name}
                  </p>
                  <p className="text-slate-600">{selectedVendor.address}</p>
                  <p className="text-slate-700 font-medium">{selectedVendor.contactNo}</p>
                </div>
              )}
            </div>

            {/* Nearest Vendor Spots Highlight */}
            {nearestSpots.length > 0 && (
              <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2.5">
                  Nearest Vendor Spots
                </h2>
                <div className="space-y-2">
                  {nearestSpots.map((spot, idx) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setSelectedId(spot.id)}
                      className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                        selectedVendor?.id === spot.id
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-slate-50/60 border-slate-200 hover:bg-emerald-50/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {idx + 1}. {spot.shopName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {spot.name} · {spot.contactNo}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-800 tabular-nums shrink-0">
                        {spot.distanceKm.toFixed(1)} km
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Vendor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-lg shadow-lg max-w-md w-full p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit vendor' : 'Add vendor'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <FormField label="Shop Name" required error={formErrors.shopName}>
                <input
                  type="text"
                  value={form.shopName}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, shopName: e.target.value }));
                    setFormErrors((p) => ({ ...p, shopName: '' }));
                  }}
                  placeholder="e.g. Shree Ganesh Electronics Distributors"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <FormField label="Vendor / Contact Name" required error={formErrors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, name: e.target.value }));
                    setFormErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="e.g. Ramesh Kulkarni"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <FormField label="Phone Number" required error={formErrors.contactNo}>
                <input
                  type="text"
                  value={form.contactNo}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, contactNo: e.target.value }));
                    setFormErrors((p) => ({ ...p, contactNo: '' }));
                  }}
                  placeholder="e.g. +91 98204 51230"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <FormField label="Category Supplied">
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  placeholder="e.g. Electronics & Accessories"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <FormField label="Address">
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Shop/Plot number, street, city, PIN..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Latitude (optional)">
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                    placeholder="e.g. 18.9612"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                  />
                </FormField>
                <FormField label="Longitude (optional)">
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                    placeholder="e.g. 72.8161"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                  />
                </FormField>
              </div>

              <FormField label="Vendor Picture">
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={form.image.startsWith('data:') ? '' : form.image}
                    onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder={
                      form.image.startsWith('data:')
                        ? 'Uploaded from device'
                        : 'https://...'
                    }
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                  </button>
                </div>
              </FormField>

              <FormField label="Status">
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </FormField>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(targetDelete)}
        title="Delete vendor"
        message={`Are you sure you want to remove "${targetDelete?.shopName || targetDelete?.name}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
