require 'json'
require 'uri'
require 'yaml'

root = File.expand_path('../_site', __dir__)
data = File.read("#{root}/assets/newspaper/events.js")
events = JSON.parse(data.split("events: ", 2).last.split(",\n  donation:", 2).first)
expected = Dir["#{root}/qifa-talk/{past,upcoming}/*.html"].map { |p| p.delete_prefix(root) }
routes = events.map { |e| URI::DEFAULT_PARSER.unescape(e.fetch('route')) }
# Verify an old bookmark goes to the same topic in both languages.
expected.delete_if do |path|
  next false unless File.read(root + path).include?('http-equiv="refresh"')
  game = events.find { |e| e['name'].first == '游戏人间' }
  abort "Unexpected redirect #{path}" unless path == '/qifa-talk/past/071.html' && game
  ['', '/en'].each do |prefix|
    html = File.read(root + prefix + path)
    abort "Wrong redirect #{path}" unless html.include?(%Q(content="0;url=#{prefix}#{game['route']}"))
  end
  true
end
abort 'Newspaper list differs from published events' unless routes.sort == expected.sort
abort 'Check the donation link' unless data.include?(YAML.load_file('_config.yml').fetch('donation_url'))
pages = {'/' => 'top', '/about/' => 'about', '/past/' => 'past', '/upcoming/' => 'upcoming'}
events.zip(routes).each do |event, path|
  pages[path] = "issue-#{event.fetch('id')}"
  image = event.fetch('image')
  abort "Missing poster for #{path}" unless image.empty? || File.file?("#{root}/assets/images/#{image}")
  event.fetch('refs').each do |link|
    abort "Missing resource for #{path}" unless event.fetch('copy')[link.fetch('row')] && link.fetch('href').start_with?('https://')
  end
end
pages.each do |path, key|
  ['', '/en'].each do |prefix|
    html = File.read("#{root}#{prefix}#{path}#{'index.html' if path.end_with?('/')}")
    abort "Edition missing on #{prefix}#{path}" unless html.include?(%Q(id="edition" data-page="#{key}"))
    abort "Personal address on #{path}" if html.match?(/\bWA\s+\d{5}\b/)
  end
end
puts "PASS: newspaper covers #{pages.size} page pairs with #{events.size} real events"
