import React, { useEffect, useState } from "react";
import Search from "./components/Search.jsx";
import Spinner from "./components/Spinner.jsx";
import MovieCard from "./components/MovieCard.jsx";
import { useDebounce } from "react-use";
import { getTrendingMovies, updateSearchCount } from "./appwrite.js";

const API_BASE_URL = "https://api.themoviedb.org/3";
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const API_OPTIONS = {
  method: "GET",
  headers: {
    accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
  },
};

const App = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [movieList, setMovieList] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  useDebounce(() => setDebouncedSearchTerm(searchTerm), 500, [searchTerm]);

  const fetchMovies = async (query = "") => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const endpoint = query
        ? `${API_BASE_URL}/search/movie?query=${encodeURIComponent(query)}`
        : `${API_BASE_URL}/discover/movie?sort_by=popularity.desc`;

      const response = await fetch(endpoint, API_OPTIONS);

      if (!response.ok) {
        throw new Error("Failed to fetch movies");
      }

      const data = await response.json();

      if (data.Response === "False") {
        setErrorMessage(data.Error || "Failed to fetch movies");
        setMovieList([]);
        return;
      }
      setMovieList(data.results || []);

      if (query && data.results.length > 0) {
        await updateSearchCount(query, data.results[0]);
      }
    } catch (error) {
      console.error(`Error fetching movies: ${error}`);
      setErrorMessage("Error fetching movies. Please try again later...");
    } finally {
      setIsLoading(false);
    }
  };

  const loadTrendingMovies = async () => {
    try {
      const movies = await getTrendingMovies();
      setTrendingMovies(movies);
    } catch (error) {
      console.error(`Error fetching movies: ${error}`);
    }
  };

  const openTrailer = async (movie) => {
    const movieId = movie?.id || movie?.movie_id;
    const movieTitle = movie?.title || movie?.name || "";

    if (!movieId) {
      alert("No trailer available for this title.");
      return;
    }

    try {
      const videosEndpoint = `${API_BASE_URL}/movie/${movieId}/videos`;
      const videosResponse = await fetch(videosEndpoint, API_OPTIONS);

      if (!videosResponse.ok) {
        throw new Error("Failed to fetch videos");
      }

      const { results = [] } = await videosResponse.json();

      const preferred = results.find(
        (v) => v.site === "YouTube" && v.type === "Trailer"
      );
      const fallback = results.find((v) => v.site === "YouTube");
      const chosen = preferred || fallback;

      if (chosen?.key) {
        const url = `https://www.youtube.com/watch?v=${chosen.key}`;
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }

      // As a last resort, try a YouTube search by title
      if (movieTitle) {
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
          movieTitle + " trailer"
        )}`;
        window.open(searchUrl, "_blank", "noopener,noreferrer");
        return;
      }

      alert("No trailer available for this title.");
    } catch (err) {
      console.error(err);
      alert("No trailer available for this title.");
    }
  };

  useEffect(() => {
    fetchMovies(debouncedSearchTerm);
  }, [debouncedSearchTerm]);

  useEffect(() => {
    loadTrendingMovies();
  }, []);

  return (
    <main>
      <div className="pattern"></div>
      <div className="wrapper">
        <header>
          <img src="./banner.png" alt="Hero Banner" />
          <h1>
            Find Movies You'll{" "}
            <span className="text-gradient">Enjoy Without the Hassle</span>{" "}
          </h1>

          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </header>

        {trendingMovies.length > 0 && (
          <section className="trending">
            <h2>Trending Movies</h2>
            <ul>
              {trendingMovies.map((movie, index) => (
                <li key={movie.id || movie.movie_id}>
                  <p>{index + 1}</p>
                  <img
                    src={movie.poster_url}
                    alt={movie.title || "Trending movie"}
                    onClick={() => openTrailer(movie)}
                    style={{ cursor: "pointer" }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="all-movies">
          <h2>All Movies</h2>
          {isLoading ? (
            <Spinner />
          ) : errorMessage ? (
            <p className="text-red-500">{errorMessage}</p>
          ) : (
            <ul>
              {movieList.map((movie) => (
                <MovieCard key={movie.id} movie={movie} onOpenTrailer={openTrailer} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default App;
