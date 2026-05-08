import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-gray-900 tracking-tight">
      
      {/* 1. ULTRA-CLEAN NAVBAR (Glassmorphism Effect) */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-gray-100/50">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Minimalist Logo */}
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg leading-none">H²</span>
            </div>
            <span className="font-semibold text-lg tracking-tight">Tech Solutions</span>
          </div>
          
          {/* Invisible Desktop Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-500">
            <span className="hover:text-black cursor-pointer transition-colors">Services</span>
            <span className="hover:text-black cursor-pointer transition-colors">Work</span>
            <span className="hover:text-black cursor-pointer transition-colors">About</span>
          </div>

          {/* Clean Login Button */}
          <Link 
            href="/login" 
            className="text-sm font-medium bg-black text-white px-5 py-2.5 rounded-full hover:bg-gray-800 transition-colors shadow-sm"
          >
            Client Login
          </Link>
        </div>
      </nav>

      {/* 2. MINIMALIST HERO SECTION */}
      <section className="relative pt-24 pb-32 overflow-hidden">
        <div className="max-w-4xl mx-auto px-6 text-center">
          
          {/* Subtle Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100/80 border border-gray-200/50 text-xs font-semibold text-gray-600 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            Accepting new projects for 2026
          </div>

          {/* Massive, Clean Typography */}
          <h1 className="text-6xl md:text-7xl font-extrabold tracking-tighter mb-6 leading-[1.1]">
            We build digital <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-500">
              products that scale.
            </span>
          </h1>
          
          <p className="text-lg text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed font-light">
            A premium software development agency crafting beautiful, high-performance web and mobile applications. Track your project's journey through our exclusive client portal.
          </p>

          {/* Elegant Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button className="w-full sm:w-auto px-8 py-3.5 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-all">
              Start a Project
            </button>
            <Link 
              href="/login" 
              className="w-full sm:w-auto px-8 py-3.5 bg-white text-black border border-gray-200 text-sm font-medium rounded-full hover:border-gray-300 hover:bg-gray-50 transition-all shadow-sm"
            >
              Access Portal
            </Link>
          </div>
        </div>
      </section>

      {/* 3. REFINED SERVICES CARDS */}
      <section className="py-24 bg-white border-t border-gray-100">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Card 1 */}
            <div className="p-8 rounded-[2rem] bg-[#fafafa] border border-gray-100 hover:border-gray-200 transition-colors group">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-gray-50 text-xl mb-6 group-hover:scale-110 transition-transform">
                ⚡
              </div>
              <h3 className="text-lg font-semibold mb-2">Web Engineering</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Modern, responsive, and SEO-optimized web applications built with Next.js and scalable cloud architectures.
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-8 rounded-[2rem] bg-[#fafafa] border border-gray-100 hover:border-gray-200 transition-colors group">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-gray-50 text-xl mb-6 group-hover:scale-110 transition-transform">
                📱
              </div>
              <h3 className="text-lg font-semibold mb-2">Mobile Apps</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Native-feeling cross-platform mobile experiences that keep your users engaged on both iOS and Android.
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-8 rounded-[2rem] bg-[#fafafa] border border-gray-100 hover:border-gray-200 transition-colors group">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-gray-50 text-xl mb-6 group-hover:scale-110 transition-transform">
                🎨
              </div>
              <h3 className="text-lg font-semibold mb-2">Digital Design</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Minimalist, user-centric interfaces designed to convert. We focus on usability and pixel-perfect aesthetics.
              </p>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}