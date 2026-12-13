import React, { useState } from 'react';
import { Search, MapPin, Globe, Loader2, X } from 'lucide-react';

import {
    searchCatalogueLocations,
    searchExternalLocations
} from '../services/navigationApi.js';

export default function LocationSearch({
    label,
    placeholder,
    selected,
    onSelect,
    disabled = false
}) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searched, setSearched] = useState(false);

    const handleSearch = async (external = false) => {
        const value = query.trim();

        if (value.length < 3 || value.length > 120) {
            setError('Enter 3 to 120 characters.');
            return;
        }

        setLoading(true);
        setError('');
        setResults([]);
        setSearched(false);

        try {
            if (external) {
                const response =
                    await searchExternalLocations(value);

                setResults(response.data || []);
            } else {
                const locations =
                    await searchCatalogueLocations(value);

                setResults(locations);
            }

            setSearched(true);

        } catch (err) {
            setError(
                err.message || 'Unable to search locations.'
            );
        } finally {
            setLoading(false);
        }
    };

    const selectLocation = location => {
        onSelect(location);
        setQuery(location.name);
        setResults([]);
        setSearched(false);
        setError('');
    };

    const clearSelection = () => {
        onSelect(null);
        setQuery('');
        setResults([]);
        setSearched(false);
        setError('');
    };

    return (
        <div className="sb-nav-search">
            <label className="sb-nav-label">
                {label}
            </label>

            {selected ? (
                <div className="sb-nav-selected">
                    <MapPin size={20} />

                    <div>
                        <strong>{selected.name}</strong>
                        <small>{selected.address}</small>
                    </div>

                    <button
                        type="button"
                        disabled={disabled || loading}
                        onClick={clearSelection}
                        aria-label={`Clear ${label}`}
                    >
                        <X size={18} />
                    </button>
                </div>
            ) : (
                <>
                    <form
                        className="sb-nav-search-form"
                        onSubmit={event => {
                            event.preventDefault();
                            if (!loading && !disabled) {
                                handleSearch(false);
                            }
                        }}
                    >
                        <input
                            aria-label={label}
                            value={query}
                            placeholder={placeholder}
                            maxLength={120}
                            disabled={loading || disabled}
                            onChange={event => {
                                setQuery(event.target.value);
                                setResults([]);
                                setSearched(false);
                                setError('');
                            }}
                        />

                        <button
                            type="submit"
                            disabled={loading || disabled}
                            aria-label={`Search ${label}`}
                        >
                            {loading
                                ? <Loader2 size={18} />
                                : <Search size={18} />
                            }
                        </button>
                    </form>

                    <button
                        type="button"
                        className="sb-nav-external-button"
                        disabled={
                            loading ||
                            disabled ||
                            query.trim().length < 3
                        }
                        onClick={() => handleSearch(true)}
                    >
                        <Globe size={16} />
                        Search external places
                    </button>

                    <small className="sb-nav-search-note">
                        External search uses OpenStreetMap.
                        Search public places only, not private
                        addresses or personal information.
                    </small>
                </>
            )}

            {error && (
                <p className="sb-nav-error" role="alert">
                    {error}
                </p>
            )}

            {searched && results.length === 0 && (
                <p className="sb-nav-empty">
                    No matching locations found.
                    Try another place name.
                </p>
            )}

            {results.length > 0 && (
                <div className="sb-nav-results">
                    {results.map(location => (
                        <button
                            type="button"
                            key={location.id}
                            className="sb-nav-result"
                            disabled={disabled || loading}
                            onClick={() =>
                                selectLocation(location)
                            }
                        >
                            <MapPin size={18} />

                            <span>
                                <strong>
                                    {location.name}
                                </strong>

                                <small>
                                    {location.address}
                                </small>

                                <small>
                                    {location.source}
                                </small>
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <small>
                <a
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noreferrer"
                >
                    OpenStreetMap contributors
                </a>
            </small>
        </div>
    );
}
